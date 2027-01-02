import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors }          from '../src/apilib/cors';
import { authenticateRequest } from '../src/apilib/auth';
import { readBody }            from '../src/apilib/helpers';
import { getSettings, updateSettings, ensureDb } from '../src/apilib/db';

/** Fields safe to return to the unauthenticated public portfolio page */
const PUBLIC_FIELDS = [
  'gymName', 'gymPhone', 'gymAddress', 'gymMapsUrl',
  'gymInstagramUrl', 'gymFacebookUrl', 'gymWhatsappBooking',
  'gymTimingsWeekday', 'gymTimingsSunday',
  'statMembers', 'statCoaches', 'statFloorSize', 'statSuccessRate',
  'heroTagline', 'plansJson', 'trainerEyebrow', 'trainerHeading', 'trainerDescription',
] as const;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req as any, res as any)) return;
  await ensureDb();

  // _route is injected by vercel.json rewrites — must be read before any branch
  const route = (req.query._route as string) || '';

  // ── GET /api/settings/public  (no auth — safe public fields for Portfolio) ─
  if (route === 'public' && req.method === 'GET') {
    try {
      const all = await getSettings();
      const pub: Record<string, string> = {};
      for (const key of PUBLIC_FIELDS) pub[key] = (all as any)[key] ?? '';
      const { getPublicGymCatalog } = await import('../src/services/operationsService');
      pub.plansJson = JSON.stringify(await getPublicGymCatalog());
      return res.status(200).json(pub);
    } catch (err: any) {
      console.error('[settings/public GET]', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // ── DELETE /api/settings/clear-seed  (admin — remove demo seed data) ──────
  // Auth is required for this destructive action.
  const payload = authenticateRequest(req as any);
  if (!payload) return res.status(401).json({ error: 'Unauthorized' });

  if (route === 'clear-seed' && req.method === 'DELETE') {
    try {
      const { getPool } = await import('../src/db');
      const pool = getPool();
      await pool.query(`DELETE FROM payments      WHERE member_id LIKE 'GM-00%'`);
      await pool.query(`DELETE FROM attendance    WHERE member_id LIKE 'GM-00%'`);
      await pool.query(`DELETE FROM members       WHERE id        LIKE 'GM-00%'`);
      await pool.query(`DELETE FROM trainers      WHERE id        LIKE 'TR-0%'`);
      await pool.query(`DELETE FROM expenses      WHERE id        LIKE 'EXP-200%'`);
      await pool.query(`DELETE FROM reminder_logs WHERE id        LIKE 'LOG-300%'`);
      return res.status(200).json({ success: true, message: 'Demo seed data cleared. Your admin panel is ready.' });
    } catch (err: any) {
      console.error('[settings/clear-seed DELETE]', err);
      return res.status(500).json({ error: 'Failed to clear seed data' });
    }
  }

  // ── GET /api/settings  (admin — full settings including masked Twilio) ──────
  if (req.method === 'GET') {
    try {
      const settings = await getSettings();
      return res.status(200).json({
        ...settings,
        twilioAuthToken: settings.twilioAuthToken ? '••••••••' : '',
      });
    } catch (err: any) {
      console.error('[settings GET]', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // ── POST /api/settings  (admin — update any settings field) ─────────────────
  if (req.method === 'POST') {
    try {
      const body = await readBody(req as any);
      // Don't overwrite the real auth token if the masked placeholder was sent back
      if ((body as any).twilioAuthToken === '••••••••') delete (body as any).twilioAuthToken;
      const updated = await updateSettings(body);
      return res.status(200).json({
        success: true,
        settings: { ...updated, twilioAuthToken: updated.twilioAuthToken ? '••••••••' : '' },
      });
    } catch (err: any) {
      console.error('[settings POST]', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
