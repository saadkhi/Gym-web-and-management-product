/**
 * /api/transformations          GET (public — no auth), POST (admin)
 * /api/transformations/:id      GET (public), PUT (admin), DELETE (admin)
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors }           from '../src/apilib/cors';
import { authenticateRequest } from '../src/apilib/auth';
import { readBody }            from '../src/apilib/helpers';
import {
  getTransformations, getTransformationById,
  insertTransformation, updateTransformationRecord,
  deleteTransformationRecord, nextTransformationId,
  ensureDb,
} from '../src/apilib/db';
import type { Transformation } from '../src/types';
import { uploadToCloudinary }  from '../src/lib/cloudinary';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req as any, res as any)) return;
  await ensureDb();

  const id = (req.query._id as string) || '';

  // ── Single resource ──────────────────────────────────────────────────────
  if (id) {
    // GET /api/transformations/:id  (public)
    if (req.method === 'GET') {
      try {
        const t = await getTransformationById(id);
        if (!t) return res.status(404).json({ error: 'Transformation not found' });
        return res.status(200).json(t);
      } catch (err: any) {
        return res.status(500).json({ error: 'Internal server error' });
      }
    }

    // Remaining single-resource routes require auth
    const payload = authenticateRequest(req as any);
    if (!payload) return res.status(401).json({ error: 'Unauthorized' });

    // PUT /api/transformations/:id
    if (req.method === 'PUT') {
      try {
        const body = await readBody<Partial<Transformation>>(req as any);
        // Upload images to Cloudinary if they are data URIs
        if (body.beforeImg && body.beforeImg.startsWith('data:')) {
          body.beforeImg = await uploadToCloudinary(body.beforeImg, 'members');
        }
        if (body.afterImg && body.afterImg.startsWith('data:')) {
          body.afterImg = await uploadToCloudinary(body.afterImg, 'members');
        }
        const updated = await updateTransformationRecord(id, body);
        if (!updated) return res.status(404).json({ error: 'Transformation not found' });
        return res.status(200).json(updated);
      } catch (err: any) {
        console.error('[transformations PUT]', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
    }

    // DELETE /api/transformations/:id
    if (req.method === 'DELETE') {
      try {
        await deleteTransformationRecord(id);
        return res.status(200).json({ success: true });
      } catch (err: any) {
        return res.status(500).json({ error: 'Internal server error' });
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Collection ───────────────────────────────────────────────────────────

  // GET /api/transformations  (public — only published)
  if (req.method === 'GET') {
    try {
      const adminParam = req.query.all as string | undefined;
      // ?all=1 requires auth and returns all including unpublished
      if (adminParam === '1') {
        const payload = authenticateRequest(req as any);
        if (!payload) return res.status(401).json({ error: 'Unauthorized' });
        return res.status(200).json(await getTransformations(false));
      }
      return res.status(200).json(await getTransformations(true));
    } catch (err: any) {
      console.error('[transformations GET]', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // POST /api/transformations  (admin only)
  const payload = authenticateRequest(req as any);
  if (!payload) return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'POST') {
    try {
      const body = await readBody<Partial<Transformation>>(req as any);
      if (!body.clientName) return res.status(400).json({ error: 'clientName is required' });

      // Upload images if data URIs
      let beforeImg = body.beforeImg || '';
      let afterImg  = body.afterImg  || '';
      if (beforeImg.startsWith('data:')) beforeImg = await uploadToCloudinary(beforeImg, 'members');
      if (afterImg.startsWith('data:'))  afterImg  = await uploadToCloudinary(afterImg,  'members');

      const newId = await nextTransformationId();
      const transformation: Transformation = {
        id:            newId,
        clientName:    body.clientName,
        age:           Number(body.age)          || 0,
        category:      (body.category as any)    || 'fatloss',
        duration:      body.duration             || '',
        statPrimary:   body.statPrimary          || '',
        statSecondary: body.statSecondary        || '',
        beforeImg,
        afterImg,
        trainerName:   body.trainerName          || '',
        quote:         body.quote                || '',
        displayOrder:  Number(body.displayOrder) || 0,
        isPublished:   body.isPublished !== false,
        createdAt:     new Date().toISOString().split('T')[0],
      };

      await insertTransformation(transformation);
      return res.status(201).json(transformation);
    } catch (err: any) {
      console.error('[transformations POST]', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
