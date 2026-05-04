import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ChevronDown, Info, MapPin, Sparkles } from 'lucide-react';
import {
  findPlannerPlace,
  getPlacesForState,
  indiaPlannerCities,
  indiaStateNamesSorted,
} from '../data/indiaCatalog';
import { useTrip } from '../context/TripContext';
import { fetchForecast } from '../services/weather';
import { fetchLiveStays, fetchNearbyPlaces } from '../services/traveliaApi';
import type { Hotel, Place, WeatherDay } from '../types';
import CalendarPanel from '../components/planner/CalendarPanel';
import WeatherPanel from '../components/planner/WeatherPanel';
import FiltersPanel from '../components/planner/FiltersPanel';
import ExploreTabs from '../components/planner/ExploreTabs';

function statusMessage(status: string): string {
  switch (status) {
    case 'planning':
      return 'Planning across India — tune ₹ budget, star tiers, and weather before you go.';
    case 'booked':
      return 'Trip booked — use live maps links and backup indoor spots from the forecast.';
    case 'traveling':
      return 'On the ground — enable location to sort stays & sights by distance.';
    default:
      return 'Trip complete — save favourites from OpenStreetMap for your next India route.';
  }
}

export default function Home() {
  const {
    destinationId,
    setDestinationId,
    tripStart,
    tripEnd,
    setTripRange,
    tripStatus,
    userCoords,
    locationEnabled,
    deviceGeocodeLabel,
    deviceLocationLoading,
  } = useTrip();

  const city = useMemo(() => {
    return findPlannerPlace(destinationId) ?? indiaPlannerCities[0]!;
  }, [destinationId]);

  const placesInSelectedState = useMemo(() => {
    const st = city.state ?? '';
    return getPlacesForState(st);
  }, [city.state]);

  useEffect(() => {
    if (
      placesInSelectedState.length &&
      !placesInSelectedState.some((p) => p.id === destinationId)
    ) {
      setDestinationId(placesInSelectedState[0]!.id);
    }
  }, [placesInSelectedState, destinationId, setDestinationId]);

  const [stays, setStays] = useState<Hotel[]>([]);
  const [staysLoading, setStaysLoading] = useState(false);
  const [staysError, setStaysError] = useState<string | null>(null);
  const [dataHints, setDataHints] = useState<{ stays?: string; places?: string }>({});

  const [cityPlaces, setCityPlaces] = useState<Place[]>([]);

  const [selectedStayId, setSelectedStayId] = useState<string | null>(null);
  const [hotelNearbyPlaces, setHotelNearbyPlaces] = useState<Place[]>([]);
  const [nearbySuggestionsLoading, setNearbySuggestionsLoading] = useState(false);

  const [weatherDays, setWeatherDays] = useState<WeatherDay[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedStayId(null);
    setHotelNearbyPlaces([]);
    setDataHints((h) => ({ ...h, stays: undefined }));
    let cancelled = false;
    async function loadStays() {
      setStaysLoading(true);
      setStaysError(null);
      try {
        const { hotels, meta } = await fetchLiveStays(city.id);
        if (cancelled) return;
        setStays(hotels);
        setDataHints((h) => ({
          ...h,
          stays: meta.fallback && meta.hint ? meta.hint : undefined,
        }));
      } catch (e) {
        if (!cancelled) {
          setStays([]);
          setStaysError(e instanceof Error ? e.message : 'Could not load stays');
          setDataHints((h) => ({ ...h, stays: undefined }));
        }
      } finally {
        if (!cancelled) setStaysLoading(false);
      }
    }
    loadStays();
    return () => {
      cancelled = true;
    };
  }, [city.id]);

  useEffect(() => {
    let cancelled = false;
    setDataHints((h) => ({ ...h, places: undefined }));
    async function loadCityPlaces() {
      try {
        const { places, meta } = await fetchNearbyPlaces(
          city.latitude,
          city.longitude,
          14_000,
          city.id,
        );
        if (cancelled) return;
        setCityPlaces(places);
        setDataHints((h) => ({
          ...h,
          places: meta.fallback && meta.hint ? meta.hint : undefined,
        }));
      } catch {
        if (!cancelled) {
          setCityPlaces([]);
          setDataHints((h) => ({ ...h, places: undefined }));
        }
      }
    }
    loadCityPlaces();
    return () => {
      cancelled = true;
    };
  }, [city.id, city.latitude, city.longitude]);

  const selectedStay = useMemo(
    () => stays.find((s) => s.id === selectedStayId) ?? null,
    [stays, selectedStayId],
  );

  useEffect(() => {
    const stay = selectedStay;
    if (!stay) {
      setHotelNearbyPlaces([]);
      setNearbySuggestionsLoading(false);
      return;
    }
    let cancelled = false;
    async function loadNearby() {
      setNearbySuggestionsLoading(true);
      try {
        const { places: list } = await fetchNearbyPlaces(
          stay.latitude,
          stay.longitude,
          4500,
          city.id,
        );
        if (!cancelled) setHotelNearbyPlaces(list);

      } catch {
        if (!cancelled) setHotelNearbyPlaces([]);
      } finally {
        if (!cancelled) setNearbySuggestionsLoading(false);
      }
    }
    loadNearby();
    return () => {
      cancelled = true;
    };
  }, [selectedStay, city.id]);

  const displayPlaces = useMemo(() => {
    if (!selectedStay) return cityPlaces;
    if (nearbySuggestionsLoading) return cityPlaces;
    if (hotelNearbyPlaces.length > 0) return hotelNearbyPlaces;
    return cityPlaces;
  }, [selectedStay, nearbySuggestionsLoading, hotelNearbyPlaces, cityPlaces]);

  const placesHeadline = useMemo(() => {
    if (!selectedStay) return `Sights around ${city.name}`;
    if (nearbySuggestionsLoading) return `Loading picks near ${selectedStay.name}…`;
    if (hotelNearbyPlaces.length > 0) return `Suggested near ${selectedStay.name}`;
    return `Regional sights (expand map coverage near ${selectedStay.name})`;
  }, [selectedStay, nearbySuggestionsLoading, hotelNearbyPlaces.length, city.name]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const days = await fetchForecast(city.latitude, city.longitude, 10);
        if (!cancelled) setWeatherDays(days);
      } catch {
        if (!cancelled) {
          setWeatherError('Weather service unreachable — planner continues without live sky data.');
          setWeatherDays([]);
        }
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [city.latitude, city.longitude]);

  const tripDayLabels = useMemo(() => {
    if (!tripStart || !tripEnd) return [];
    const labels: string[] = [];
    const lo = tripStart < tripEnd ? tripStart : tripEnd;
    const hi = tripStart < tripEnd ? tripEnd : tripStart;
    const cur = new Date(lo);
    while (cur <= hi) {
      labels.push(format(cur, 'yyyy-MM-dd'));
      cur.setDate(cur.getDate() + 1);
    }
    return labels;
  }, [tripStart, tripEnd]);

  const stateLabel = city.state ? `${city.state} · ` : '';

  return (
    <main className="flex-1">
      <div className="relative overflow-hidden border-b border-gray-200/80 bg-gradient-to-br from-white via-emerald-50/35 to-teal-50/25">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#00aa6c]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-56 w-56 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-11 md:py-14 relative">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#008f5a]/90 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#00aa6c]" />
                Planner · India
              </p>
              <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold text-[#1a1a1a] tracking-tight leading-[1.08]">
                Curated visuals.
                <span className="block mt-1 bg-gradient-to-r from-[#00aa6c] via-[#009959] to-teal-600 bg-clip-text text-transparent">
                  Live mapped stays.
                </span>
              </h1>
              <p className="mt-4 text-gray-600 text-lg leading-relaxed">
                <span className="font-medium text-gray-800">{stateLabel}</span>
                {city.tagline}
              </p>
              {locationEnabled && userCoords && (
                <div className="mt-5 flex flex-wrap items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-sm text-[#0f2922]">
                  <MapPin className="h-5 w-5 shrink-0 text-[#00aa6c] mt-0.5" aria-hidden />
                  <div>
                    <p className="font-semibold text-[#006845]">Your device location</p>
                    <p className="mt-1 text-gray-800 leading-snug">
                      {deviceLocationLoading && !deviceGeocodeLabel
                        ? 'Resolving address…'
                        : deviceGeocodeLabel ??
                          `${userCoords.latitude.toFixed(5)}, ${userCoords.longitude.toFixed(5)}`}
                    </p>
                    <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                      Trip catalogue city is still <strong>{city.name}</strong> — distance sorting & “Nearby only” use your GPS vs listings here. Use “Align planner” in filters if you want the dropdown to match where you are.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="relative shrink-0 w-full lg:max-w-md space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="planner-state"
                    className="text-xs font-bold uppercase tracking-wide text-gray-500"
                  >
                    State / UT
                  </label>
                  <div className="relative">
                    <select
                      id="planner-state"
                      value={city.state ?? ''}
                      onChange={(e) => {
                        const st = e.target.value;
                        const list = getPlacesForState(st);
                        if (list.length) setDestinationId(list[0]!.id);
                      }}
                      className="appearance-none w-full rounded-2xl border border-gray-200/90 bg-white/90 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.12)] pl-5 pr-11 py-3 font-semibold text-[#1a1a1a] cursor-pointer hover:border-[#00aa6c]/45 focus:outline-none focus:ring-4 focus:ring-[#00aa6c]/18 backdrop-blur-sm"
                    >
                      {indiaStateNamesSorted.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="planner-locality"
                    className="text-xs font-bold uppercase tracking-wide text-gray-500"
                  >
                    Place / locality
                  </label>
                  <div className="relative">
                    <select
                      id="planner-locality"
                      value={destinationId}
                      onChange={(e) => setDestinationId(e.target.value)}
                      className="appearance-none w-full rounded-2xl border border-gray-200/90 bg-white/90 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.12)] pl-5 pr-11 py-3 font-semibold text-[#1a1a1a] cursor-pointer hover:border-[#00aa6c]/45 focus:outline-none focus:ring-4 focus:ring-[#00aa6c]/18 backdrop-blur-sm"
                    >
                      {placesInSelectedState.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                Stays & weather use this pin. Delhi includes neighbourhoods like{' '}
                <strong>Karol Bagh</strong>; other states list cities — we add more localities over time.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-[1.25rem] bg-gradient-to-r from-emerald-700 via-[#00aa6c] to-teal-600 text-white px-6 py-5 shadow-[0_20px_50px_-12px_rgba(0,170,108,0.45)] ring-1 ring-white/20">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/95">Trip status</p>
            <p className="mt-1 text-lg font-display font-semibold capitalize">{tripStatus}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{statusMessage(tripStatus)}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr] xl:grid-cols-[360px_1fr] items-start">
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:overflow-x-hidden lg:overscroll-y-contain lg:pb-2 lg:pr-2 sidebar-scrollable">
          <CalendarPanel start={tripStart} end={tripEnd} onChange={setTripRange} />
          <WeatherPanel
            days={weatherDays}
            loading={weatherLoading}
            error={weatherError}
            cityName={`${city.name}`}
            tripDayLabels={tripDayLabels}
          />
          <FiltersPanel />
        </aside>

        <div className="space-y-6">
          {(dataHints.stays || dataHints.places) && (
            <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50 to-orange-50/80 px-5 py-4 shadow-sm">
              <p className="flex items-center gap-2 font-semibold text-amber-950 text-sm">
                <Info className="h-4 w-4 shrink-0 text-amber-700" />
                Data notice — planner stays usable
              </p>
              <ul className="mt-3 space-y-2 text-sm text-amber-950/90 leading-relaxed list-disc pl-5">
                {dataHints.stays && <li>{dataHints.stays}</li>}
                {dataHints.places && <li>{dataHints.places}</li>}
              </ul>
            </div>
          )}

          <ExploreTabs
            city={city}
            hotels={stays}
            places={displayPlaces}
            userLatLng={userCoords}
            staysLoading={staysLoading}
            staysError={staysError}
            selectedStayId={selectedStayId}
            onSelectStay={setSelectedStayId}
            placesHeadline={placesHeadline}
            nearbySuggestionsLoading={nearbySuggestionsLoading && !!selectedStay}
          />
          <footer className="text-center text-xs text-gray-500 pb-8 leading-relaxed max-w-3xl mx-auto">
            Stays & sights are streamed from{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              className="text-[#00aa6c] underline"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap
            </a>{' '}
            contributors via Overpass — coverage & star tags vary by city. Weather from{' '}
            <a
              href="https://open-meteo.com/"
              className="text-[#00aa6c] underline"
              target="_blank"
              rel="noreferrer"
            >
              Open‑Meteo
            </a>
            . ₹ prices are estimates for planning, not live rack rates. Hotel photos are high‑quality stock (
            <a href="https://unsplash.com" className="text-[#00aa6c] underline" target="_blank" rel="noreferrer">
              Unsplash
            </a>
            ), paired by stay — not always the exact building. Run{' '}
            <code className="bg-gray-100 px-1 rounded">npm run dev</code> so the local API can reach Overpass.
          </footer>
        </div>
      </div>
    </main>
  );
}
