export const FIT_TRIBE_ADDRESS = 'W5VH+9QR, Saima Jinnah Avenue Apartments, Karachi, Pakistan';
export const FIT_TRIBE_MAP_URL = 'https://www.google.com/maps/place/Fit+Tribe+Health+and+Fitness/data=!4m2!3m1!1s0x0:0x3fe6b946f9c4e878';
export const FIT_TRIBE_MAP_EMBED = 'https://maps.google.com/maps?q=' + encodeURIComponent(FIT_TRIBE_ADDRESS) + '&output=embed';

const LEGACY_ADDRESSES = new Set([
  'Rimjhim Tower, Safoor, near KESC Society, Gulzar-e-Hijri, Scheme 33, Karachi 75270',
  'Rimjhim Tower, Safoor, Gulzar-e-Hijri, Scheme 33, Karachi 75270',
]);

export function normalizeFitTribeLocation<T extends { gymAddress?: string; gymMapsUrl?: string }>(settings: T): T {
  return {
    ...settings,
    ...(LEGACY_ADDRESSES.has(settings.gymAddress?.trim() || '') ? { gymAddress: FIT_TRIBE_ADDRESS } : {}),
    ...(settings.gymMapsUrl === 'https://maps.app.goo.gl/1gbbwvmXgQaLRVNM9' ? { gymMapsUrl: FIT_TRIBE_MAP_URL } : {}),
  };
}
