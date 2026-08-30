/**
 * Migration 006 — Fix reminder_logs FK constraint
 *
 * The original migration 001 added FK on reminder_logs.member_id with
 * ON DELETE SET NULL, but the column has a NOT NULL constraint, causing
 * member deletions to fail with:
 *   "null value in column member_id violates not-null constraint"
 *
 * Fix: drop the SET NULL constraint and replace with ON DELETE CASCADE
 * so reminder_logs are automatically deleted when a member is deleted.
 */

import type { Migration } from './runner';

export const migration006: Migration = {
  version: '006',
  name:    'fix_reminder_logs_fk_cascade',
  async up(client) {
    // Drop the old SET NULL constraint if it exists
    await client.query(`
      ALTER TABLE reminder_logs
        DROP CONSTRAINT IF EXISTS fk_reminder_logs_member_id
    `);

    // Re-add with CASCADE so deleting a member deletes their logs
    await client.query(`
      ALTER TABLE reminder_logs
        ADD CONSTRAINT fk_reminder_logs_member_id
        FOREIGN KEY (member_id) REFERENCES members(id)
        ON DELETE CASCADE
    `);
  },
};
