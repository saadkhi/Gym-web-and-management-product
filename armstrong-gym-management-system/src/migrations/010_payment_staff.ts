import type { Migration } from './runner';
export const migration010: Migration = {
  version: '010', name: 'payment_staff',
  async up(client) {
    await client.query("ALTER TABLE payments ADD COLUMN IF NOT EXISTS received_by TEXT NOT NULL DEFAULT ''");
  },
};
