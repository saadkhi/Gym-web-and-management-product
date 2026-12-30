import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from '../src/apilib/cors';
import { authenticateRequest } from '../src/apilib/auth';
import { readBody } from '../src/apilib/helpers';
import { ensureDb } from '../src/db';
import { listOperations, saveOperation } from '../src/services/operationsService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req as any, res as any)) return;
  if (!authenticateRequest(req as any)) return res.status(401).json({ error: 'Unauthorized' });
  try {
    await ensureDb();
    if (req.method === 'GET') return res.status(200).json(await listOperations());
    if (!['POST', 'PUT', 'DELETE'].includes(req.method || '')) return res.status(405).json({ error: 'Method not allowed' });
    const result = await saveOperation(req.method!, await readBody(req as any));
    return res.status(result.status).json(result.body);
  } catch {
    return res.status(500).json({ error: 'Could not save or load gym records' });
  }
}
