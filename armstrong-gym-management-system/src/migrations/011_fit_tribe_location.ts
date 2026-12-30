import type { Migration } from './runner';
import { FIT_TRIBE_ADDRESS, FIT_TRIBE_MAP_URL } from '../data/fitTribeLocation';

export const migration011: Migration = {
  version: '011', name: 'fit_tribe_location',
  async up(client) {
    await client.query(
      `UPDATE settings SET gym_address = $1
       WHERE gym_address IS NULL OR gym_address IN ($2, $3, $4)`,
      [FIT_TRIBE_ADDRESS, 'Rimjhim Tower, Safoor, near KESC Society, Gulzar-e-Hijri, Scheme 33, Karachi 75270',
       'Rimjhim Tower, Safoor, Gulzar-e-Hijri, Scheme 33, Karachi 75270',
       'Rimjhim Tower, Safoor, Gulzar-e-Hijri, Scheme 33, Karachi 75270']
    );
    await client.query(
      'UPDATE settings SET gym_maps_url = $1 WHERE gym_maps_url IS NULL OR gym_maps_url = $2',
      [FIT_TRIBE_MAP_URL, 'https://maps.app.goo.gl/1gbbwvmXgQaLRVNM9']
    );
  },
};
