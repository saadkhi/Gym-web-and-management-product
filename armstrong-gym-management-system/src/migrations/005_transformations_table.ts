import type { Migration } from './runner';

export const migration005: Migration = {
  version: '005',
  name:    'transformations_table',
  async up(client) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS transformations (
        id             TEXT    PRIMARY KEY,
        client_name    TEXT    NOT NULL,
        age            INTEGER NOT NULL DEFAULT 0,
        category       TEXT    NOT NULL DEFAULT 'fatloss',
        duration       TEXT    NOT NULL DEFAULT '',
        stat_primary   TEXT    NOT NULL DEFAULT '',
        stat_secondary TEXT    NOT NULL DEFAULT '',
        before_img     TEXT    NOT NULL DEFAULT '',
        after_img      TEXT    NOT NULL DEFAULT '',
        trainer_name   TEXT    NOT NULL DEFAULT '',
        quote          TEXT    NOT NULL DEFAULT '',
        display_order  INTEGER NOT NULL DEFAULT 0,
        is_published   BOOLEAN NOT NULL DEFAULT TRUE,
        created_at     TEXT    NOT NULL
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_transformations_published ON transformations(is_published)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_transformations_order ON transformations(display_order ASC)`);
  },
};
