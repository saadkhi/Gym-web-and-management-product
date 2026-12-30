import type { Migration } from './runner';
import { DEFAULT_PLANS, FIT_TRIBE_CONTACT, FIT_TRIBE_WHATSAPP } from '../data/fitTribePricing';

export const migration007: Migration = {
  version: '007',
  name: 'fit_tribe_website_pricing',
  async up(client) {
    await client.query(
      `UPDATE settings SET gym_name = $1, gym_phone = $2,
       gym_whatsapp_booking = $3, plans_json = $4 WHERE id = 1`,
      ['Fit Tribe Health & Fitness', FIT_TRIBE_CONTACT, FIT_TRIBE_WHATSAPP, JSON.stringify(DEFAULT_PLANS)]
    );
  },
};
