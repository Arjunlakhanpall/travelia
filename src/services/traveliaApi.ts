import type { Hotel, Place } from '../types';
import { mapApiStay } from '../utils/stayPricing';

export interface FetchMeta {
  fallback: boolean;
  hint?: string;
}

interface StaysResponse {
  stays: Array<{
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
  }>;
  fallback?: boolean;
  fallbackHint?: string;
  error?: string;
}

interface NearbyResponse {
  places: Place[];
  fallback?: boolean;
  fallbackHint?: string;
  error?: string;
}

export async function fetchLiveStays(cityId: string): Promise<{ hotels: Hotel[]; meta: FetchMeta }> {
  async function requestStays(id: string): Promise<{ res: Response; data: StaysResponse }> {
    const res = await fetch(`/api/stays?cityId=${encodeURIComponent(id)}`);
    const data = (await res.json()) as StaysResponse;
    return { res, data };
  }

  let res: Response;
  let data: StaysResponse;
  try {
    ({ res, data } = await requestStays(cityId));
  } catch {
    throw new Error(
      'Cannot reach the Travelia API — run `npm run dev` so the server on port 8787 starts with Vite.',
    );
  }

  if (!res.ok && data.error === 'Unknown cityId') {
    ({ res, data } = await requestStays('in-delhi-karol-bagh'));
  }
  if (!res.ok) {
    throw new Error(data.error ?? `Could not load stays (HTTP ${res.status})`);
  }

  const rows = Array.isArray(data.stays) ? data.stays : [];
  const hotels = rows.map(mapApiStay);
  const meta: FetchMeta = {
    fallback: Boolean(data.fallback),
    hint: typeof data.fallbackHint === 'string' ? data.fallbackHint : undefined,
  };
  return { hotels, meta };
}

export async function fetchNearbyPlaces(
  lat: number,
  lon: number,
  radiusM: number,
  cityId: string,
): Promise<{ places: Place[]; meta: FetchMeta }> {
  const q = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radiusM: String(radiusM),
    cityId,
  });

  let res: Response;
  try {
    res = await fetch(`/api/nearby?${q}`);
  } catch {
    throw new Error(
      'Cannot reach the Travelia API — run `npm run dev` so port 8787 is available for live map data.',
    );
  }

  const data = (await res.json()) as NearbyResponse;
  if (!res.ok) {
    throw new Error(data.error ?? `Could not load nearby places (HTTP ${res.status})`);
  }

  const places = Array.isArray(data.places) ? data.places : [];
  const meta: FetchMeta = {
    fallback: Boolean(data.fallback),
    hint: typeof data.fallbackHint === 'string' ? data.fallbackHint : undefined,
  };
  return { places, meta };
}
