import type { Migration } from './runner';
export const migration009: Migration = {
  version: '009', name: 'member_fee_details',
  async up(client) {
    await client.query(`ALTER TABLE members
      ADD COLUMN IF NOT EXISTS registration_fee NUMERIC NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS training_fee NUMERIC NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS training_type TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS preferred_shift TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS is_inactive BOOLEAN NOT NULL DEFAULT FALSE`);
  },
};
