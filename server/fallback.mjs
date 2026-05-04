/** Demo stays & sights when Overpass is down, rate-limited, or returns nothing useful. */

export function buildFallbackStays(city) {
  const kinds = ['hotel', 'resort', 'guest_house', 'hostel', 'motel', 'apartment'];
  const hoods = ['City centre', 'Heritage quarter', 'Waterfront', 'Garden district', 'CBD'];
  return Array.from({ length: 14 }, (_, i) => {
    const lat = city.lat + Math.sin(i * 1.73) * 0.045 + (i % 3) * 0.005;
    const lon = city.lon + Math.cos(i * 1.31) * 0.045 + Math.floor(i / 3) * 0.006;
    const stars = [5, 4, 4, 3, null, 5, 4][i % 7];
    const kind = kinds[i % kinds.length];
    return {
      id: `demo/${city.id}/${i}`,
      cityId: city.id,
      osmType: 'demo',
      osmId: 900000 + i,
      name: `${city.name} · Demo stay ${i + 1}`,
      latitude: lat,
      longitude: lon,
      starsOsm: stars,
      stayKind: kind,
      neighborhood: hoods[i % hoods.length],
      amenities: ['Wi‑Fi', 'Demo listing'],
      osmUrl: `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${lat},${lon}`)}`,
    };
  });
}

export function buildFallbackPlaces(lat, lon, cityId) {
  const rows = [
    ['Heritage quarter walk', 'attraction'],
    ['Sunset viewpoint ridge', 'viewpoint'],
    ['Regional museum trail', 'museum'],
    ['Central lakeside park', 'park'],
    ['Temple & ghats circuit', 'place_of_worship'],
    ['Evening food street', 'attraction'],
    ['Gallery & craft lanes', 'gallery'],
    ['Old fort & ramparts', 'historic'],
    ['Riverfront promenade', 'attraction'],
    ['Botanical garden morning', 'park'],
    ['Spice market sensory tour', 'attraction'],
    ['Sunrise ridge trek', 'viewpoint'],
  ];
  return rows.map(([name, cat], i) => {
    const plat = lat + Math.sin(i * 2.07) * 0.038;
    const plon = lon + Math.cos(i * 1.91) * 0.038;
    const rating = 4.28 + (i % 6) * 0.09;
    return {
      id: `demo/place/${cityId}/${i}`,
      cityId,
      name,
      category: cat,
      latitude: plat,
      longitude: plon,
      rating: Math.min(4.92, rating),
      reviewCount: 0,
      estimatedDurationHours: cat === 'museum' ? 3 : cat === 'park' ? 2 : 2,
      description:
        'Demo itinerary stop — check opening hours on Google Maps before you go. (Shown when live OpenStreetMap data is unavailable.)',
      osmUrl: `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${plat},${plon}`)}`,
    };
  });
}
