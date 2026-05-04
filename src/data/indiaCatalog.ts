import type { City } from '../types';
import baseRows from './indiaCities.json';
import extraRows from './indiaExtraLocalities.json';

type RawRow = { id: string; name: string; state: string; lat: number; lon: number };

function toCity(r: RawRow): City {
  return {
    id: r.id,
    name: r.name,
    country: 'India',
    state: r.state,
    latitude: r.lat,
    longitude: r.lon,
    tagline: `${r.name}, ${r.state} — mapped stays & sights centred on this area.`,
  };
}

/** Extras first so hyper-local pins (e.g. Karol Bagh) win over older whole-city ids with same region. */
function mergePlannerRows(): City[] {
  const map = new Map<string, City>();
  for (const r of extraRows as RawRow[]) {
    map.set(r.id, toCity(r));
  }
  for (const r of baseRows as RawRow[]) {
    if (!map.has(r.id)) map.set(r.id, toCity(r));
  }
  return [...map.values()];
}

export const indiaPlannerCities = mergePlannerRows();

export const indiaStateNamesSorted = [
  ...new Set(indiaPlannerCities.map((c) => c.state).filter(Boolean) as string[]),
].sort((a, b) => a.localeCompare(b));

export function getPlacesForState(state: string): City[] {
  return indiaPlannerCities
    .filter((c) => c.state === state)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export function findPlannerPlace(id: string): City | undefined {
  return indiaPlannerCities.find((c) => c.id === id);
}
