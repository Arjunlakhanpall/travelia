import cors from 'cors';
import express from 'express';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildFallbackPlaces, buildFallbackStays } from './fallback.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

/** Multiple public endpoints — Overpass often rate-limits or times out on one region. */
const OVERPASS_ENDPOINTS = [
  'https://lz4.overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const PORT = Number(process.env.PORT) || 8787;

function loadPlannerDestinations(root) {
  const base = JSON.parse(readFileSync(path.join(root, 'src/data/indiaCities.json'), 'utf8'));
  const extra = JSON.parse(
    readFileSync(path.join(root, 'src/data/indiaExtraLocalities.json'), 'utf8'),
  );
  const map = new Map();
  for (const r of extra) map.set(r.id, r);
  for (const r of base) if (!map.has(r.id)) map.set(r.id, r);
  return [...map.values()];
}

const cities = loadPlannerDestinations(ROOT);

function bboxAround(lat, lon, dLat = 0.11, dLon = 0.13) {
  return {
    south: lat - dLat,
    north: lat + dLat,
    west: lon - dLon,
    east: lon + dLon,
  };
}

async function overpass(query) {
  let lastErr;
  for (const url of OVERPASS_ENDPOINTS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Travelia/1.2 (India planner; educational demo; low volume)',
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(34000),
        });
        if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
        return await res.json();
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

function elementCoords(el) {
  if (typeof el.lat === 'number' && typeof el.lon === 'number') {
    return { lat: el.lat, lon: el.lon };
  }
  if (el.center && typeof el.center.lat === 'number') {
    return { lat: el.center.lat, lon: el.center.lon };
  }
  return null;
}

function parseStars(tags) {
  const raw = tags.stars ?? tags.hotel_stars;
  if (raw == null || raw === '') return null;
  const s = String(raw).trim();
  const n = parseInt(s.replace(/\*/g, ''), 10);
  if (!Number.isNaN(n) && n >= 1 && n <= 7) return n;
  const lower = s.toLowerCase();
  if (lower.includes('five') || /^5/.test(lower)) return 5;
  if (lower.includes('four') || /^4/.test(lower)) return 4;
  if (lower.includes('three') || /^3/.test(lower)) return 3;
  return null;
}

function stayKind(tags) {
  return tags.tourism ?? tags.accommodation ?? 'stay';
}

function amenityTags(tags) {
  const out = [];
  if (tags.internet_access || tags.wifi === 'yes') out.push('Wi‑Fi');
  if (tags.pool === 'yes' || tags.swimming_pool === 'yes') out.push('Pool');
  if (tags.air_conditioning === 'yes') out.push('AC');
  if (tags.breakfast === 'yes') out.push('Breakfast');
  if (tags['rooms'] || tags.room_count) out.push(`${tags.rooms ?? tags.room_count} rooms`);
  if (tags.brand) out.push(String(tags.brand));
  return out.slice(0, 6);
}

function formatStay(el, cityId) {
  const tags = el.tags ?? {};
  const c = elementCoords(el);
  if (!c) return null;
  const type = el.type;
  const stars = parseStars(tags);
  const kind = stayKind(tags);
  const name =
    tags.name ??
    tags['name:en'] ??
    tags.operator ??
    (kind === 'hotel' ? 'Hotel (unnamed on map)' : 'Stay (unnamed on map)');
  const suburb = tags['addr:suburb'] ?? tags['addr:district'] ?? tags['addr:city'] ?? '';
  const id = `${type}/${el.id}`;
  const osmUrl = `https://www.openstreetmap.org/${type}/${el.id}`;
  return {
    id,
    cityId,
    osmType: type,
    osmId: el.id,
    name,
    latitude: c.lat,
    longitude: c.lon,
    starsOsm: stars,
    stayKind: kind,
    neighborhood: suburb || 'Mapped stay',
    amenities: amenityTags(tags),
    osmUrl,
  };
}

function formatPlace(el, cityId, fallbackCategory) {
  const tags = el.tags ?? {};
  const c = elementCoords(el);
  if (!c) return null;
  const type = el.type;
  const name =
    tags.name ?? tags['name:en'] ?? fallbackCategory ?? 'Point of interest';
  let category = fallbackCategory;
  if (tags.tourism) category = String(tags.tourism);
  else if (tags.historic) category = `historic:${tags.historic}`;
  else if (tags.leisure) category = String(tags.leisure);
  else if (tags.amenity) category = String(tags.amenity);
  else if (tags.natural) category = `natural:${tags.natural}`;
  else if (!category) category = 'place';

  const descParts = [];
  if (tags.description) descParts.push(String(tags.description).slice(0, 220));
  else if (tags.wikipedia) descParts.push(`Wikipedia tag: ${tags.wikipedia}`);
  else descParts.push(`Community‑mapped ${category.replace(/_/g, ' ')} in OpenStreetMap.`);

  const id = `${type}/${el.id}`;
  const importance =
    tags.wikipedia || tags.wikidata ? 4.6 : tags.tourism === 'museum' ? 4.5 : 4.2;
  return {
    id,
    cityId,
    name,
    category,
    latitude: c.lat,
    longitude: c.lon,
    rating: Math.min(4.9, importance + (name.length % 5) * 0.02),
    reviewCount: 0,
    estimatedDurationHours: category.includes('museum') ? 3 : category.includes('park') ? 2 : 2,
    description: descParts[0],
    osmUrl: `https://www.openstreetmap.org/${type}/${el.id}`,
  };
}

function staysQuery(south, west, north, east) {
  return `
[out:json][timeout:40];
(
  node["tourism"="hotel"](${south},${west},${north},${east});
  way["tourism"="hotel"](${south},${west},${north},${east});
  node["tourism"="guest_house"](${south},${west},${north},${east});
  way["tourism"="guest_house"](${south},${west},${north},${east});
  node["tourism"="motel"](${south},${west},${north},${east});
  way["tourism"="motel"](${south},${west},${north},${east});
  node["tourism"="hostel"](${south},${west},${north},${east});
  way["tourism"="hostel"](${south},${west},${north},${east});
  node["tourism"="apartment"](${south},${west},${north},${east});
  way["tourism"="apartment"](${south},${west},${north},${east});
  node["tourism"="chalet"](${south},${west},${north},${east});
  way["tourism"="chalet"](${south},${west},${north},${east});
  node["tourism"="resort"](${south},${west},${north},${east});
  way["tourism"="resort"](${south},${west},${north},${east});
);
out center 100;
`.trim();
}

function nearbyQuery(lat, lon, radiusM) {
  const r = Math.min(Math.max(radiusM, 800), 12000);
  return `
[out:json][timeout:35];
(
  node["tourism"="attraction"](around:${r},${lat},${lon});
  way["tourism"="attraction"](around:${r},${lat},${lon});
  node["tourism"="museum"](around:${r},${lat},${lon});
  way["tourism"="museum"](around:${r},${lat},${lon});
  node["tourism"="viewpoint"](around:${r},${lat},${lon});
  node["tourism"="gallery"](around:${r},${lat},${lon});
  node["historic"](around:${r},${lat},${lon});
  way["historic"](around:${r},${lat},${lon});
  node["leisure"="park"](around:${r},${lat},${lon});
  way["leisure"="park"](around:${r},${lat},${lon});
  node["amenity"="place_of_worship"](around:${r},${lat},${lon});
  way["amenity"="place_of_worship"](around:${r},${lat},${lon});
);
out center 55;
`.trim();
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, cities: cities.length });
});

app.get('/api/cities', (_req, res) => {
  res.json(cities);
});

app.get('/api/stays', async (req, res) => {
  const cityId = String(req.query.cityId ?? '');
  const city =
    cities.find((c) => c.id === cityId) ??
    cities.find((c) => c.id === 'in-delhi-karol-bagh') ??
    cities[0];
  if (!city) {
    res.status(500).json({ error: 'No planner cities available on server' });
    return;
  }

  const { south, north, west, east } = bboxAround(city.lat, city.lon);
  let stays = [];
  let fallback = false;
  let fallbackHint = '';

  try {
    const json = await overpass(staysQuery(south, west, north, east));
    const elements = json.elements ?? [];
    for (const el of elements) {
      const row = formatStay(el, city.id);
      if (row) stays.push(row);
    }
    stays.sort((a, b) => (b.starsOsm ?? 0) - (a.starsOsm ?? 0) || a.name.localeCompare(b.name));

    if (stays.length === 0) {
      stays = buildFallbackStays(city);
      fallback = true;
      fallbackHint =
        'OpenStreetMap has no stays mapped in this box yet — demo listings let you keep planning.';
    }
  } catch (e) {
    console.error('Overpass /stays failed:', e?.message ?? e);
    stays = buildFallbackStays(city);
    fallback = true;
    fallbackHint =
      'Live map data is busy or blocked — demo stays are shown so the app still works. Retry later for real OSM pins.';
  }

  res.json({
    requestedCityId: cityId || null,
    cityId: city.id,
    count: stays.length,
    stays,
    fallback,
    ...(fallback ? { fallbackHint } : {}),
  });
});

app.get('/api/nearby', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const radiusM = Number(req.query.radiusM ?? 4500);
  const cityId = String(req.query.cityId ?? 'in-india');
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    res.status(400).json({ error: 'lat and lon required' });
    return;
  }

  let places = [];
  let fallback = false;
  let fallbackHint = '';

  try {
    const json = await overpass(nearbyQuery(lat, lon, radiusM));
    const elements = json.elements ?? [];
    const raw = [];
    for (const el of elements) {
      const tags = el.tags ?? {};
      let fb = 'sight';
      if (tags.tourism) fb = String(tags.tourism);
      else if (tags.historic) fb = 'historic';
      else if (tags.leisure === 'park') fb = 'park';
      const row = formatPlace(el, cityId, fb);
      if (row) raw.push(row);
    }
    const seen = new Set();
    const deduped = [];
    for (const p of raw) {
      const key = `${p.name}-${p.latitude.toFixed(4)}-${p.longitude.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(p);
    }
    deduped.sort((a, b) => b.rating - a.rating);

    if (deduped.length === 0) {
      places = buildFallbackPlaces(lat, lon, cityId);
      fallback = true;
      fallbackHint =
        'No mapped sights in this radius — demo attractions & parks fill your itinerary.';
    } else {
      places = deduped;
    }
  } catch (e) {
    console.error('Overpass /nearby failed:', e?.message ?? e);
    places = buildFallbackPlaces(lat, lon, cityId);
    fallback = true;
    fallbackHint =
      'Sight lookup failed — demo places around this pin keep Things to do & itinerary running.';
  }

  res.json({
    count: places.length,
    places,
    fallback,
    ...(fallback ? { fallbackHint } : {}),
  });
});

/** Reverse geocode for “your location” UI (Nominatim — low volume only). */
app.get('/api/reverse-geocode', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    res.status(400).json({ error: 'lat and lon required' });
    return;
  }
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
    url.searchParams.set('format', 'json');
    url.searchParams.set('zoom', '16');
    url.searchParams.set('addressdetails', '1');
    const r = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'TraveliaPlanner/1.3 (educational trip planner)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(14000),
    });
    if (!r.ok) throw new Error(`Nominatim HTTP ${r.status}`);
    const data = await r.json();
    const addr = data.address ?? {};
    const parts = [
      addr.suburb || addr.neighbourhood || addr.quarter,
      addr.hamlet || addr.village || addr.town || addr.city || addr.municipality,
      addr.state || addr.region,
      addr.country,
    ].filter(Boolean);
    const shortLabel = parts.length
      ? parts.join(', ')
      : typeof data.display_name === 'string'
        ? data.display_name.slice(0, 140)
        : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    res.json({ shortLabel, displayName: data.display_name ?? null });
  } catch (e) {
    console.error('reverse-geocode:', e?.message ?? e);
    res.json({
      shortLabel: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      fallback: true,
    });
  }
});

const dist = path.join(ROOT, 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

app.listen(PORT, () => {
  console.log(`Travelia API + static on http://localhost:${PORT}`);
});
