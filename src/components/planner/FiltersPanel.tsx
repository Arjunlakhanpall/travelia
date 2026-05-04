import { useEffect, useMemo } from 'react';
import { Loader2, MapPin, Navigation, Radar } from 'lucide-react';
import type { StayStarFilter, TripStatus } from '../../types';
import { useTrip } from '../../context/TripContext';
import { indiaPlannerCities } from '../../data/indiaCatalog';
import { nearestPlannerCity } from '../../utils/nearestPlannerCity';

const statuses: { id: TripStatus; label: string }[] = [
  { id: 'planning', label: 'Planning' },
  { id: 'booked', label: 'Booked' },
  { id: 'traveling', label: 'Traveling' },
  { id: 'completed', label: 'Completed' },
];

export default function FiltersPanel() {
  const {
    destinationId,
    setDestinationId,
    maxPricePerNight,
    setMaxPricePerNight,
    minRating,
    setMinRating,
    tripStatus,
    setTripStatus,
    locationEnabled,
    setLocationEnabled,
    setUserCoords,
    nearbyOnly,
    setNearbyOnly,
    nearbyRadiusKm,
    setNearbyRadiusKm,
    userCoords,
    stayStarFilter,
    setStayStarFilter,
    setDeviceGeocodeLabel,
    setDeviceLocationLoading,
    deviceGeocodeLabel,
    deviceLocationLoading,
  } = useTrip();

  const selectedCityName =
    indiaPlannerCities.find((c) => c.id === destinationId)?.name ?? 'Selected city';

  const nearest = useMemo(() => {
    if (!userCoords) return null;
    return nearestPlannerCity(userCoords.latitude, userCoords.longitude);
  }, [userCoords]);

  useEffect(() => {
    if (!locationEnabled || !userCoords) return;

    let cancelled = false;
    setDeviceLocationLoading(true);
    setDeviceGeocodeLabel(null);

    const q = new URLSearchParams({
      lat: String(userCoords.latitude),
      lon: String(userCoords.longitude),
    });

    fetch(`/api/reverse-geocode?${q}`)
      .then((r) => r.json())
      .then((data: { shortLabel?: string }) => {
        if (cancelled) return;
        setDeviceGeocodeLabel(
          typeof data.shortLabel === 'string'
            ? data.shortLabel
            : `${userCoords.latitude.toFixed(4)}, ${userCoords.longitude.toFixed(4)}`,
        );
      })
      .catch(() => {
        if (!cancelled) {
          setDeviceGeocodeLabel(
            `${userCoords.latitude.toFixed(4)}, ${userCoords.longitude.toFixed(4)}`,
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDeviceLocationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locationEnabled, userCoords, setDeviceGeocodeLabel, setDeviceLocationLoading]);

  const starFilters: { id: StayStarFilter; label: string }[] = [
    { id: 'all', label: 'All stars' },
    { id: 'unrated', label: 'Unrated' },
    { id: 'three', label: '3★' },
    { id: 'four', label: '4★' },
    { id: 'five', label: '5★+' },
  ];

  function enableLocation() {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported in this browser.');
      return;
    }
    setDeviceGeocodeLabel(null);
    setDeviceLocationLoading(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocationEnabled(true);
      },
      () => {
        setLocationEnabled(false);
        setUserCoords(null);
        setDeviceGeocodeLabel(null);
        setDeviceLocationLoading(false);
        alert('Could not read your location. Check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 18_000, maximumAge: 60_000 },
    );
  }

  function disableLocation() {
    setLocationEnabled(false);
    setUserCoords(null);
    setNearbyOnly(false);
    setDeviceGeocodeLabel(null);
    setDeviceLocationLoading(false);
  }

  const distLabel =
    nearest &&
    (nearest.distanceKm < 1
      ? `${Math.round(nearest.distanceKm * 1000)} m`
      : nearest.distanceKm < 100
        ? `${nearest.distanceKm.toFixed(1)} km`
        : `${Math.round(nearest.distanceKm)} km`);

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm space-y-5">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#1a1a1a] mb-1">Trip status</h2>
        <p className="text-xs text-gray-600 mb-3">Keeps your planner mood and copy in sync.</p>
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setTripStatus(s.id)}
              className={[
                'rounded-full px-4 py-2 text-sm font-medium border transition-colors',
                tripStatus === s.id
                  ? 'border-[#00aa6c] bg-emerald-50 text-[#008f5a]'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300',
              ].join(' ')}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-baseline gap-2 mb-2">
          <label htmlFor="budget" className="font-medium text-[#1a1a1a] text-sm">
            Max ₹ / night (estimate)
          </label>
          <span className="text-sm font-semibold text-[#00aa6c]">
            ₹{maxPricePerNight.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          id="budget"
          type="range"
          min={500}
          max={45000}
          step={250}
          value={Math.min(maxPricePerNight, 45000)}
          onChange={(e) => setMaxPricePerNight(Number(e.target.value))}
          className="w-full accent-[#00aa6c]"
        />
        <div className="flex justify-between text-[11px] text-gray-500 mt-1">
          <span>₹500</span>
          <span>₹45k+</span>
        </div>
        <p className="text-[11px] text-gray-500 mt-2 leading-snug">
          Nightly rates are modeled from stay type & mapped star tags — adjust for your budget band.
        </p>
      </div>

      <div>
        <p className="font-medium text-[#1a1a1a] text-sm mb-2">Hotel stars (OpenStreetMap)</p>
        <div className="flex flex-wrap gap-2">
          {starFilters.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStayStarFilter(s.id)}
              className={[
                'rounded-full px-3 py-1.5 text-sm border',
                stayStarFilter === s.id
                  ? 'border-[#00aa6c] bg-emerald-50 text-[#008f5a] font-semibold'
                  : 'border-gray-200 hover:border-gray-300',
              ].join(' ')}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-medium text-[#1a1a1a] text-sm mb-2">Minimum experience rating</p>
        <div className="flex flex-wrap gap-2">
          {[3, 3.5, 4, 4.5].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={[
                'rounded-full px-3 py-1.5 text-sm border',
                minRating === r
                  ? 'border-[#00aa6c] bg-emerald-50 text-[#008f5a] font-semibold'
                  : 'border-gray-200 hover:border-gray-300',
              ].join(' ')}
            >
              {r}+ stars
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 pt-4 space-y-3">
        <div className="flex items-center gap-2 font-medium text-[#1a1a1a] text-sm">
          <Navigation className="h-4 w-4 text-[#00aa6c]" />
          Current location (GPS)
        </div>
        <p className="text-xs text-gray-600 leading-relaxed">
          We resolve your position to a place name and compare it to the catalogue city in the header.
          Sorting & “Nearby only” measure distance from your GPS to each listing.
        </p>
        <div className="flex flex-wrap gap-2">
          {!locationEnabled ? (
            <button
              type="button"
              onClick={enableLocation}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1a1a1a] text-white px-4 py-2.5 text-sm font-semibold hover:bg-black"
            >
              <MapPin className="h-4 w-4" />
              Enable location
            </button>
          ) : (
            <button
              type="button"
              onClick={disableLocation}
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
            >
              Stop sharing location
            </button>
          )}
        </div>

        {locationEnabled && userCoords && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-3 space-y-2 text-xs text-gray-800">
            <div className="flex items-start gap-2">
              {(deviceLocationLoading || !deviceGeocodeLabel) && (
                <Loader2 className="h-4 w-4 shrink-0 text-[#00aa6c] animate-spin mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#0f2922]">Detected near</p>
                <p className="mt-1 leading-snug break-words">
                  {deviceGeocodeLabel ??
                    (deviceLocationLoading
                      ? 'Resolving address…'
                      : `${userCoords.latitude.toFixed(5)}, ${userCoords.longitude.toFixed(5)}`)}
                </p>
                <p className="mt-2 text-[11px] text-gray-600 leading-snug">
                  Catalogue: <strong>{selectedCityName}</strong>
                </p>
              </div>
            </div>

            {nearest && distLabel && nearest.city.id !== destinationId && (
              <div className="pt-2 border-t border-emerald-100/80 space-y-2">
                <p className="text-[11px] text-gray-700 leading-snug">
                  Closest planner city to your GPS is{' '}
                  <strong>
                    {nearest.city.name}, {nearest.city.state}
                  </strong>{' '}
                  (~{distLabel} away). Your dropdown is still set to <strong>{selectedCityName}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setDestinationId(nearest.city.id)}
                  className="w-full rounded-lg bg-[#00aa6c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#008f5a]"
                >
                  Align planner to {nearest.city.name}
                </button>
              </div>
            )}

            {nearest && nearest.city.id === destinationId && (
              <p className="text-[11px] text-emerald-800 font-medium pt-1">
                GPS is closest to your selected catalogue city (~{distLabel}).
              </p>
            )}
          </div>
        )}

        <div
          className={[
            'rounded-xl border p-4 space-y-3',
            locationEnabled ? 'border-emerald-100 bg-emerald-50/40' : 'border-gray-100 bg-gray-50 opacity-60',
          ].join(' ')}
        >
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-gray-300 accent-[#00aa6c] h-4 w-4"
              checked={nearbyOnly}
              disabled={!locationEnabled}
              onChange={(e) => setNearbyOnly(e.target.checked)}
            />
            <span className="text-sm font-medium flex items-center gap-2">
              <Radar className="h-4 w-4 text-[#00aa6c]" />
              Nearby only (within radius of your GPS)
            </span>
          </label>
          {nearbyOnly && locationEnabled && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">Radius</span>
                <span className="font-semibold text-[#00aa6c]">{nearbyRadiusKm} km</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                step={1}
                value={nearbyRadiusKm}
                onChange={(e) => setNearbyRadiusKm(Number(e.target.value))}
                className="w-full accent-[#00aa6c]"
              />
              <p className="text-[11px] text-gray-600 mt-2 leading-snug">
                Filters stays/sights to your GPS within this radius. If nothing appears, widen the radius or align the planner city above.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
