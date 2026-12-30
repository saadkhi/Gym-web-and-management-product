import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from '../src/apilib/cors';
import { authenticateRequest } from '../src/apilib/auth';
import { readBody } from '../src/apilib/helpers';
import { ensureDb } from '../src/db';
import { markAttendance } from '../src/services/bulkAttendance';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req as any, res as any)) return;
  if (!authenticateRequest(req as any)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    await ensureDb();
    const { memberIds, date } = await readBody(req as any);
    const result = await markAttendance(memberIds, date);
    return res.status(result.status).json(result.body);
  } catch { return res.status(500).json({ error: 'Could not save attendance' }); }
}
