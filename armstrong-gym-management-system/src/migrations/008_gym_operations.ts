import type { Migration } from './runner';
import { INITIAL_GYM_PLANS } from '../data/operationsCatalog';

export const migration008: Migration = {
  version: '008',
  name: 'gym_operations_and_member_numbers',
  async up(client) {
    await client.query('CREATE SEQUENCE IF NOT EXISTS fit_tribe_member_number');
    await client.query(`
      SELECT setval('fit_tribe_member_number', GREATEST(COALESCE(MAX(
        substring(id from '[0-9]+$')::bigint), 0), 1),
        COALESCE(MAX(substring(id from '[0-9]+$')::bigint), 0) >= 1)
      FROM members WHERE id ~ '^(FT|GM-)[0-9]+$'
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS gym_operations (
        id BIGSERIAL PRIMARY KEY,
        kind TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    for (const plan of INITIAL_GYM_PLANS) {
      await client.query('INSERT INTO gym_operations (kind, data) VALUES ($1, $2::jsonb)', ['plan', JSON.stringify(plan)]);
    }
    for (const [name, price] of [['Personal training', 15000], ['General training', 8000], ['Group class', 10000]] as const) {
      await client.query('INSERT INTO gym_operations (kind, data) VALUES ($1, $2::jsonb)', ['training', JSON.stringify({ name, price, active: true })]);
    }
  },
};
