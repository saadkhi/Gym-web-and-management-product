import { getPool } from '../db';
import type { OperationKind, OperationRecord, GymPlan } from '../data/operationsCatalog';

const kinds: OperationKind[] = ['plan', 'day-pass', 'staff', 'payroll', 'device-log', 'training', 'payroll-settings'];
const numberFields: Partial<Record<OperationKind, string[]>> = {
  plan: ['price', 'months', 'bonusMonths', 'familyMembers'],
  'day-pass': ['amount'], staff: ['monthlySalary'], training: ['price'],
  payroll: ['presentDays', 'dailyRate', 'lateFine', 'net'],
  'payroll-settings': ['cycleDay', 'lateFine'],
};

export async function listOperations(): Promise<OperationRecord[]> {
  const { rows } = await getPool().query(
    'SELECT id, kind, data, created_at AS "createdAt" FROM gym_operations ORDER BY id'
  );
  return rows.map(row => ({ ...row, id: Number(row.id) }));
}

export async function findGymPlan(name: string): Promise<GymPlan | undefined> {
  const { rows } = await getPool().query(
    "SELECT data FROM gym_operations WHERE kind = 'plan' AND lower(data->>'name') = lower($1) LIMIT 1", [name]
  );
  return rows[0]?.data;
}

export async function getPublicGymCatalog() {
  const { rows } = await getPool().query("SELECT kind, data FROM gym_operations WHERE kind IN ('plan', 'training') ORDER BY id");
  const plans = rows.filter(r => r.kind === 'plan' && r.data.active).map(({ data: p }) => ({
    group: Number(p.familyMembers) > 1 ? 'family' : 'membership',
    name: p.name, price: 'Rs. ' + Number(p.price).toLocaleString('en-US'),
    period: '/ ' + p.months + (Number(p.months) === 1 ? ' month' : ' months'),
    badge: Number(p.bonusMonths) ? p.bonusMonths + ' MONTHS FREE' : 'FIT TRIBE',
    badgeColor: 'bg-[#D6AC50] text-[#17120A] border-[#D6AC50]/50',
    description: p.features || '', popular: Number(p.bonusMonths) > 0,
    features: [...(p.registrationFree ? ['Registration free'] : ['Registration fee: Rs. 5,000']),
      ...(Number(p.bonusMonths) ? [p.bonusMonths + ' free months'] : [])],
  }));
  const training = rows.filter(r => r.kind === 'training' && r.data.active).map(({ data: p }) => ({
    group: 'training', name: p.name, price: 'Rs. ' + Number(p.price).toLocaleString('en-US'),
    period: '', badge: 'TRAINING', badgeColor: 'bg-white/10 text-white border-white/20',
    description: '', features: [], popular: false,
  }));
  return [...plans, ...training];
}

async function publishCatalog() {
  const catalog = await getPublicGymCatalog();
  await getPool().query('UPDATE settings SET plans_json = $1 WHERE id = 1', [JSON.stringify(catalog)]);
}

export async function saveOperation(method: string, body: any) {
  const kind = body?.kind as OperationKind;
  const id = Number(body?.id);
  if (!kinds.includes(kind)) return { status: 400, body: { error: 'Unknown record type' } };
  if (method === 'DELETE') {
    const result = await getPool().query('DELETE FROM gym_operations WHERE id = $1 AND kind = $2', [id, kind]);
    if (result.rowCount && (kind === 'plan' || kind === 'training')) await publishCatalog();
    return { status: result.rowCount ? 200 : 404, body: { success: !!result.rowCount } };
  }
  const data = body?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { status: 400, body: { error: 'Record details are required' } };
  }
  for (const field of numberFields[kind] || []) {
    if (!Number.isFinite(Number(data[field])) || Number(data[field]) < 0) {
      return { status: 400, body: { error: `Invalid ${field}` } };
    }
  }
  const required: Record<OperationKind, string[]> = {
    plan: ['name'], 'day-pass': ['name', 'passType', 'date', 'validUntil'],
    staff: ['name', 'role'], payroll: ['staffId', 'name', 'periodStart', 'periodEnd'],
    'device-log': ['memberId', 'date', 'time', 'source'], training: ['name'], 'payroll-settings': [],
  };
  if (required[kind].some(key => !String(data[key] ?? '').trim())) {
    return { status: 400, body: { error: 'Complete all required fields' } };
  }
  if (kind === 'staff' && (Number(data.commissionPercent || 0) < 0 || Number(data.commissionPercent || 0) > 100)) {
    return { status: 400, body: { error: 'Commission must be between 0 and 100 percent' } };
  }
  if (kind === 'plan' && (Number(data.months) < 1 || Number(data.familyMembers) < 1)) {
    return { status: 400, body: { error: 'Duration and member count must be at least 1' } };
  }
  const sql = method === 'POST'
    ? 'INSERT INTO gym_operations (kind, data) VALUES ($1, $2::jsonb) RETURNING id, kind, data, created_at AS "createdAt"'
    : method === 'PUT'
      ? 'UPDATE gym_operations SET data = $2::jsonb WHERE kind = $1 AND id = $3 RETURNING id, kind, data, created_at AS "createdAt"'
      : '';
  if (!sql) return { status: 405, body: { error: 'Method not allowed' } };
  const { rows } = await getPool().query(sql, method === 'POST' ? [kind, JSON.stringify(data)] : [kind, JSON.stringify(data), id]);
  if (rows[0] && (kind === 'plan' || kind === 'training')) await publishCatalog();
  return rows[0]
    ? { status: method === 'POST' ? 201 : 200, body: { ...rows[0], id: Number(rows[0].id) } }
    : { status: 404, body: { error: 'Record not found' } };
}


export async function planMonths(name: string, fallback: number): Promise<number> {
  const plan = await findGymPlan(name);
  return plan ? Number(plan.months) + Number(plan.bonusMonths || 0) : fallback;
}
