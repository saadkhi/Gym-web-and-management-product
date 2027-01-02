import type { Migration } from './runner';
export const migration012: Migration = {
  version: '012', name: 'editable_trainer_section',
  async up(client) {
    await client.query(`ALTER TABLE settings
      ADD COLUMN IF NOT EXISTS trainer_eyebrow TEXT DEFAULT 'Meet the champions',
      ADD COLUMN IF NOT EXISTS trainer_heading TEXT DEFAULT 'Elite Gym Trainers',
      ADD COLUMN IF NOT EXISTS trainer_description TEXT DEFAULT 'Certified master coaches ready to transform your strength, physique, and athletic output.'`);
  },
};
