import type { Hotel } from '../types';
import { hotelImageForStayId } from '../data/hotelImages';

function hashJitter(id: string, mod: number): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % mod;
}

export function estimateInrPerNight(
  starsOsm: number | null | undefined,
  stayKind: string | undefined,
  id: string,
): number {
  const j = hashJitter(id, 900) / 900;
  let mid = 2300;
  const k = stayKind ?? 'hotel';
  if (k === 'hostel') mid = 550 + j * 650;
  else if (k === 'guest_house') mid = 1200 + j * 1400;
  else if (k === 'motel') mid = 1100 + j * 1100;
  else if (k === 'resort') mid = 7500 + j * 9500;
  else if (k === 'apartment') mid = 2400 + j * 3200;
  else if (k === 'chalet') mid = 4200 + j * 5000;
  else mid = 1800 + j * 2600;

  if (starsOsm != null && starsOsm >= 1) {
    mid *= 1 + (starsOsm - 3) * 0.2;
  }
  return Math.max(400, Math.round(mid / 50) * 50);
}

export function syntheticRating(starsOsm: number | null | undefined, stayKind: string | undefined): number {
  if (starsOsm != null && starsOsm >= 1) {
    return Math.min(4.95, 3.75 + starsOsm * 0.22);
  }
  const k = stayKind ?? '';
  if (k === 'resort') return 4.42;
  if (k === 'hostel') return 3.92;
  return 4.08;
}

export function gradientFromId(id: string): string {
  const palettes = [
    'from-rose-200 via-orange-100 to-amber-100',
    'from-sky-200 via-indigo-100 to-violet-100',
    'from-emerald-200 via-teal-100 to-cyan-100',
    'from-fuchsia-200 via-pink-100 to-rose-100',
    'from-amber-200 via-orange-100 to-yellow-100',
    'from-blue-200 via-sky-100 to-indigo-50',
    'from-lime-200 via-green-50 to-emerald-50',
    'from-purple-200 via-violet-100 to-fuchsia-50',
  ];
  return palettes[hashJitter(id, palettes.length)];
}

export function mapApiStay(row: {
  id: string;
  cityId: string;
  name: string;
  latitude: number;
  longitude: number;
  starsOsm?: number | null;
  stayKind?: string;
  neighborhood?: string;
  amenities?: string[];
  osmUrl?: string;
}): Hotel {
  const stayKind = row.stayKind ?? 'hotel';
  const starsOsm = row.starsOsm ?? null;
  const pricePerNight = estimateInrPerNight(starsOsm, stayKind, row.id);
  const rating = syntheticRating(starsOsm, stayKind);
  const kindLabel =
    stayKind === 'guest_house'
      ? 'Guest house'
      : stayKind === 'hostel'
        ? 'Hostel'
        : stayKind === 'motel'
          ? 'Motel'
          : stayKind === 'resort'
            ? 'Resort'
            : stayKind === 'apartment'
              ? 'Serviced apartment'
              : stayKind === 'chalet'
                ? 'Chalet'
                : 'Hotel';

  const amenities = [
    kindLabel,
    ...(row.amenities ?? []),
    ...(starsOsm ? [`${starsOsm}★ on map`] : ['Star rating not mapped']),
  ];

  return {
    id: row.id,
    cityId: row.cityId,
    name: row.name,
    pricePerNight,
    rating,
    reviewCount: 0,
    imageUrl: hotelImageForStayId(row.id),
    imageGradient: gradientFromId(row.id),
    amenities,
    neighborhood: row.neighborhood || 'Mapped stay',
    latitude: row.latitude,
    longitude: row.longitude,
    starsOsm,
    stayKind,
    osmUrl: row.osmUrl,
  };
}
