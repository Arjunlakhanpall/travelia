import { useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ExternalLink,
  Landmark,
  Loader2,
  MapPinned,
  Sparkles,
  Route,
} from 'lucide-react';
import type { City, Hotel, Place, StayStarFilter } from '../../types';
import RatingStars from '../RatingStars';
import { buildItinerary, pickHotelForBudget, type DayPlan } from '../../utils/itinerary';
import { distanceKm } from '../../utils/geo';
import { useTrip } from '../../context/TripContext';

type TabId = 'hotels' | 'places' | 'itinerary';

interface Props {
  city: City;
  hotels: Hotel[];
  places: Place[];
  userLatLng: { latitude: number; longitude: number } | null;
  staysLoading: boolean;
  staysError: string | null;
  selectedStayId: string | null;
  onSelectStay: (id: string | null) => void;
  placesHeadline: string;
  nearbySuggestionsLoading: boolean;
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Building2;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={[
        'flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold border transition-all duration-200',
        active
          ? 'border-transparent bg-gradient-to-r from-[#00aa6c] to-[#009959] text-white shadow-md shadow-[#00aa6c]/25'
          : 'border-transparent text-gray-600 hover:bg-gray-100/90 hover:text-[#1a1a1a]',
      ].join(' ')}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </button>
  );
}

function StayCardHero({ hotel }: { hotel: Hotel }) {
  const [broken, setBroken] = useState(false);
  const showImg = Boolean(hotel.imageUrl) && !broken;

  return (
    <>
      {showImg ? (
        <img
          src={hotel.imageUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-[1.1s] ease-out group-hover:scale-[1.045]"
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className={`absolute inset-0 bg-gradient-to-br ${hotel.imageGradient}`} />
      )}
      <div
        className={
          showImg
            ? 'pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-black/10'
            : 'pointer-events-none absolute inset-0 bg-gradient-to-t from-black/58 via-transparent to-transparent'
        }
      />
    </>
  );
}

function matchesStayStarFilter(stars: number | null | undefined, f: StayStarFilter): boolean {
  switch (f) {
    case 'all':
      return true;
    case 'unrated':
      return stars == null;
    case 'three':
      return stars === 3;
    case 'four':
      return stars === 4;
    case 'five':
      return stars != null && stars >= 5;
    default:
      return true;
  }
}

function mapsSearchUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
}

function bookingSearchUrl(hotel: Hotel): string {
  const q = `${hotel.name} ${hotel.neighborhood ?? ''} India`.trim();
  return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(q)}`;
}

export default function ExploreTabs({
  city,
  hotels,
  places,
  userLatLng,
  staysLoading,
  staysError,
  selectedStayId,
  onSelectStay,
  placesHeadline,
  nearbySuggestionsLoading,
}: Props) {
  const [tab, setTab] = useState<TabId>('hotels');
  const {
    tripStart,
    tripEnd,
    maxPricePerNight,
    minRating,
    nearbyOnly,
    nearbyRadiusKm,
    stayStarFilter,
  } = useTrip();

  const withDistance = useMemo(() => {
    const add = <T extends Hotel | Place>(items: T[]) =>
      items.map((item) => ({
        item,
        km:
          userLatLng != null
            ? distanceKm(
                userLatLng.latitude,
                userLatLng.longitude,
                item.latitude,
                item.longitude,
              )
            : null,
      }));

    return {
      hotels: add(hotels),
      places: add(places),
    };
  }, [hotels, places, userLatLng]);

  const filteredHotels = useMemo(() => {
    let rows = withDistance.hotels.filter(
      ({ item }) =>
        item.pricePerNight <= maxPricePerNight &&
        item.rating >= minRating &&
        matchesStayStarFilter(item.starsOsm, stayStarFilter),
    );
    if (nearbyOnly && userLatLng) {
      rows = rows.filter(({ km }) => km != null && km <= nearbyRadiusKm);
    }
    rows.sort((a, b) => {
      if (userLatLng && a.km != null && b.km != null) {
        return a.km - b.km;
      }
      const sa = a.item.starsOsm ?? 0;
      const sb = b.item.starsOsm ?? 0;
      if (sb !== sa) return sb - sa;
      return b.item.rating - a.item.rating;
    });
    return rows;
  }, [
    withDistance.hotels,
    maxPricePerNight,
    minRating,
    nearbyOnly,
    nearbyRadiusKm,
    userLatLng,
    stayStarFilter,
  ]);

  const filteredPlaces = useMemo(() => {
    let rows = withDistance.places.filter(({ item }) => item.rating >= minRating);
    if (nearbyOnly && userLatLng) {
      rows = rows.filter(({ km }) => km != null && km <= nearbyRadiusKm);
    }
    rows.sort((a, b) => {
      if (userLatLng && a.km != null && b.km != null) {
        return a.km - b.km;
      }
      return b.item.rating - a.item.rating;
    });
    return rows;
  }, [withDistance.places, minRating, nearbyOnly, nearbyRadiusKm, userLatLng]);

  const itinerary: DayPlan[] = useMemo(() => {
    if (!tripStart || !tripEnd) return [];
    const ps = places.filter((p) => p.rating >= minRating);
    return buildItinerary(tripStart, tripEnd, ps, 7);
  }, [tripStart, tripEnd, places, minRating]);

  const suggestedHotel = useMemo(
    () =>
      pickHotelForBudget(
        hotels.filter(
          (h) =>
            h.rating >= minRating &&
            h.pricePerNight <= maxPricePerNight &&
            matchesStayStarFilter(h.starsOsm, stayStarFilter),
        ),
        maxPricePerNight,
      ),
    [hotels, maxPricePerNight, minRating, stayStarFilter],
  );

  return (
    <section className="rounded-[1.75rem] border border-gray-200/80 bg-white/95 shadow-[0_28px_90px_-24px_rgba(15,23,42,0.18)] backdrop-blur-sm overflow-hidden ring-1 ring-black/[0.03]">
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-100/90 px-4 py-3 sm:px-5 bg-gradient-to-r from-gray-50/95 via-white to-emerald-50/25">
        <TabButton
          active={tab === 'hotels'}
          onClick={() => setTab('hotels')}
          icon={Building2}
          label="Live stays"
        />
        <TabButton
          active={tab === 'places'}
          onClick={() => setTab('places')}
          icon={Landmark}
          label="Things to do"
        />
        <TabButton
          active={tab === 'itinerary'}
          onClick={() => setTab('itinerary')}
          icon={Route}
          label="Itinerary"
        />
      </div>

      <div className="p-5 sm:p-7">
        {tab === 'hotels' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                <strong>{filteredHotels.length}</strong> mapped stays in{' '}
                <strong>
                  {city.name}, India
                </strong>{' '}
                — hotels, hostels, resorts & homestays from OpenStreetMap.
              </p>
              {staysLoading && (
                <span className="inline-flex items-center gap-2 text-sm text-[#00aa6c]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading live data…
                </span>
              )}
            </div>
            {staysError && (
              <p className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-3">{staysError}</p>
            )}
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredHotels.map(({ item: h, km }) => {
                const selected = h.id === selectedStayId;
                return (
                  <article
                    key={h.id}
                    className={[
                      'group rounded-[1.35rem] border overflow-hidden transition-all duration-300 bg-white cursor-pointer shadow-[0_14px_40px_-18px_rgba(15,23,42,0.14)]',
                      selected
                        ? 'border-[#00aa6c] ring-2 ring-[#00aa6c]/40 shadow-[0_22px_50px_-12px_rgba(0,170,108,0.28)]'
                        : 'border-gray-200/90 hover:shadow-[0_22px_55px_-15px_rgba(15,23,42,0.18)] hover:border-[#00aa6c]/35',
                    ].join(' ')}
                    onClick={() => onSelectStay(selected ? null : h.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectStay(selected ? null : h.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="relative h-48 overflow-hidden bg-gray-900">
                      <StayCardHero hotel={h} />
                      <span className="absolute top-3 left-3 z-[1] rounded-full bg-white/93 px-3 py-1 text-xs font-semibold text-[#1a1a1a] shadow-md backdrop-blur-sm">
                        {h.neighborhood}
                      </span>
                      {h.starsOsm != null && (
                        <span className="absolute top-3 right-3 z-[1] rounded-full bg-black/75 text-white px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ring-1 ring-white/15">
                          {h.starsOsm}★ OSM
                        </span>
                      )}
                      {km != null && (
                        <span className="absolute bottom-3 right-3 z-[1] rounded-full bg-black/72 text-white px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm">
                          {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}
                        </span>
                      )}
                      <span className="absolute bottom-3 left-3 z-[1] rounded-full bg-white/88 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-800 backdrop-blur-sm">
                        {(h.stayKind ?? 'stay').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="p-5 space-y-2 bg-gradient-to-b from-white to-gray-50/40">
                      <h3 className="font-display font-semibold text-lg text-[#1a1a1a] leading-snug">
                        {h.name}
                      </h3>
                      <RatingStars value={h.rating} reviewCount={h.reviewCount} compact />
                      <p className="text-sm font-semibold text-[#00aa6c]">
                        ₹{h.pricePerNight.toLocaleString('en-IN')}{' '}
                        <span className="text-gray-500 font-normal text-xs">/ night est.</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {h.amenities.slice(0, 5).map((a) => (
                          <span
                            key={a}
                            className="text-[11px] rounded-full bg-gray-100 px-2 py-0.5 text-gray-700"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-4">
                        <a
                          href={bookingSearchUrl(h)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#00aa6c]/35 bg-emerald-50 py-3 text-xs font-semibold text-[#007a4d] hover:bg-emerald-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Book now
                        </a>
                        <a
                          href={mapsSearchUrl(h.latitude, h.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00aa6c] to-[#009959] py-3 text-xs font-semibold text-white shadow-md shadow-[#00aa6c]/22 hover:shadow-lg"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MapPinned className="h-4 w-4" />
                          Maps
                        </a>
                        {h.osmUrl && (
                          <a
                            href={h.osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-[#00aa6c]/40"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="h-4 w-4" />
                            OSM
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 pt-1 leading-relaxed">
                        Illustrative hotel photography — tap card for sights nearby this mapped stay.
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
            {!staysLoading && !staysError && filteredHotels.length === 0 && (
              <p className="text-sm text-gray-600 text-center py-12">
                No stays match these filters for this city. Raise ₹ budget, change star tier, or pick another destination — mapping coverage varies by city.
              </p>
            )}
          </div>
        )}

        {tab === 'places' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[#1a1a1a]">{placesHeadline}</p>
                <p className="text-sm text-gray-600 mt-1">
                  Museums, viewpoints, parks & heritage mapped by the community — refreshed live from OpenStreetMap.
                </p>
              </div>
              {nearbySuggestionsLoading && (
                <span className="inline-flex items-center gap-2 text-sm text-[#00aa6c] shrink-0">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finding picks…
                </span>
              )}
            </div>
            <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 overflow-hidden">
              {filteredPlaces.map(({ item: p, km }) => (
                <li key={p.id} className="flex gap-4 p-4 hover:bg-emerald-50/30 transition-colors">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#00aa6c]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#1a1a1a]">{p.name}</p>
                        <p className="text-xs text-[#00aa6c] font-medium">{p.category}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {km != null && (
                          <span className="text-[11px] rounded-full bg-gray-100 px-2 py-1 text-gray-700 whitespace-nowrap">
                            {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km away`}
                          </span>
                        )}
                        {p.osmUrl && (
                          <a
                            href={p.osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-semibold text-[#00aa6c] hover:underline inline-flex items-center gap-1"
                          >
                            OSM <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">{p.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <RatingStars value={p.rating} reviewCount={p.reviewCount} compact />
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />~{p.estimatedDurationHours}{' '}
                        hrs
                      </span>
                      <a
                        href={mapsSearchUrl(p.latitude, p.longitude)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#1a1a1a] hover:text-[#00aa6c] inline-flex items-center gap-1"
                      >
                        Directions <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {filteredPlaces.length === 0 && !nearbySuggestionsLoading && (
              <p className="text-sm text-gray-600 text-center py-12">
                No places in range—adjust filters, widen nearby radius, or pick another area.
              </p>
            )}
          </div>
        )}

        {tab === 'itinerary' && (
          <div className="space-y-6">
            {!tripStart || !tripEnd ? (
              <p className="text-sm text-gray-600">
                Pick trip dates in the calendar to generate a draft itinerary.
              </p>
            ) : (
              <>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 flex flex-wrap gap-4 justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#008f5a]">
                      Suggested base (₹ filter)
                    </p>
                    {suggestedHotel ? (
                      <>
                        <p className="font-display text-lg font-semibold text-[#1a1a1a] mt-1">
                          {suggestedHotel.name}
                        </p>
                        <RatingStars value={suggestedHotel.rating} reviewCount={suggestedHotel.reviewCount} compact />
                        <p className="text-sm text-gray-700 mt-1">
                          Strong mapped score under ₹{maxPricePerNight.toLocaleString('en-IN')} / night (estimated) in{' '}
                          {city.name}.
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-gray-700 mt-1">
                        No stay fits this ₹ ceiling with current star filters—raise budget or include unrated stays.
                      </p>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 max-w-xs">
                    Days rotate scored sights across mornings, afternoons, and evenings. Cross-check opening hours on Maps before you travel.
                  </div>
                </div>

                <ol className="space-y-4">
                  {itinerary.map((day) => (
                    <li
                      key={day.dateLabel}
                      className="rounded-2xl border border-gray-100 bg-gray-50/40 p-4"
                    >
                      <p className="font-display font-semibold text-[#1a1a1a] flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-[#00aa6c]" />
                        {day.dateLabel}
                      </p>
                      <div className="mt-3 grid gap-3 md:grid-cols-3">
                        <div className="rounded-xl bg-white border border-gray-100 p-3">
                          <p className="text-[11px] font-bold uppercase text-gray-400">Morning</p>
                          <p className="font-medium text-[#1a1a1a]">{day.morning.name}</p>
                          <p className="text-xs text-gray-600 mt-1">{day.morning.category}</p>
                        </div>
                        <div className="rounded-xl bg-white border border-gray-100 p-3">
                          <p className="text-[11px] font-bold uppercase text-gray-400">Afternoon</p>
                          <p className="font-medium text-[#1a1a1a]">{day.afternoon.name}</p>
                          <p className="text-xs text-gray-600 mt-1">{day.afternoon.category}</p>
                        </div>
                        <div className="rounded-xl bg-white border border-gray-100 p-3">
                          <p className="text-[11px] font-bold uppercase text-gray-400">Evening</p>
                          <p className="font-medium text-[#1a1a1a]">{day.evening.name}</p>
                          <p className="text-xs text-gray-600 mt-1">{day.evening.category}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                {itinerary.length === 0 && (
                  <p className="text-sm text-gray-600">
                    Not enough rated places for this destination—try lowering minimum rating or loading regional sights from the Things to do tab.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
