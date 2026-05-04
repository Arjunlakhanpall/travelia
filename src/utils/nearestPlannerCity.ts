import { indiaPlannerCities } from '../data/indiaCatalog';
import type { City } from '../types';
import { distanceKm } from './geo';

export function nearestPlannerCity(lat: number, lon: number): { city: City; distanceKm: number } {
  let best = indiaPlannerCities[0]!;
  let bestD = Infinity;
  for (const c of indiaPlannerCities) {
    const d = distanceKm(lat, lon, c.latitude, c.longitude);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return { city: best, distanceKm: bestD };
}
