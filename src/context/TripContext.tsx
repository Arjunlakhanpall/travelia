import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { StayStarFilter, TripStatus } from '../types';

interface TripState {
  destinationId: string;
  setDestinationId: (id: string) => void;
  tripStart: Date | null;
  tripEnd: Date | null;
  setTripRange: (start: Date | null, end: Date | null) => void;
  maxPricePerNight: number;
  setMaxPricePerNight: (n: number) => void;
  minRating: number;
  setMinRating: (n: number) => void;
  tripStatus: TripStatus;
  setTripStatus: (s: TripStatus) => void;
  locationEnabled: boolean;
  setLocationEnabled: (v: boolean) => void;
  userCoords: { latitude: number; longitude: number } | null;
  setUserCoords: (c: { latitude: number; longitude: number } | null) => void;
  nearbyOnly: boolean;
  setNearbyOnly: (v: boolean) => void;
  nearbyRadiusKm: number;
  setNearbyRadiusKm: (n: number) => void;
  stayStarFilter: StayStarFilter;
  setStayStarFilter: (s: StayStarFilter) => void;
  /** Human-friendly device location from reverse geocode */
  deviceGeocodeLabel: string | null;
  setDeviceGeocodeLabel: (v: string | null) => void;
  deviceLocationLoading: boolean;
  setDeviceLocationLoading: (v: boolean) => void;
}

const TripContext = createContext<TripState | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [destinationId, setDestinationId] = useState('in-delhi-karol-bagh');
  const [tripStart, setTripStart] = useState<Date | null>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d;
  });
  const [tripEnd, setTripEnd] = useState<Date | null>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 17);
    return d;
  });
  const [maxPricePerNight, setMaxPricePerNight] = useState(12_000);
  const [minRating, setMinRating] = useState(3.5);
  const [tripStatus, setTripStatus] = useState<TripStatus>('planning');
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [userCoords, setUserCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState(8);
  const [stayStarFilter, setStayStarFilter] = useState<StayStarFilter>('all');
  const [deviceGeocodeLabel, setDeviceGeocodeLabel] = useState<string | null>(null);
  const [deviceLocationLoading, setDeviceLocationLoading] = useState(false);

  const setTripRange = useCallback((start: Date | null, end: Date | null) => {
    setTripStart(start);
    setTripEnd(end);
  }, []);

  const value = useMemo(
    () => ({
      destinationId,
      setDestinationId,
      tripStart,
      tripEnd,
      setTripRange,
      maxPricePerNight,
      setMaxPricePerNight,
      minRating,
      setMinRating,
      tripStatus,
      setTripStatus,
      locationEnabled,
      setLocationEnabled,
      userCoords,
      setUserCoords,
      nearbyOnly,
      setNearbyOnly,
      nearbyRadiusKm,
      setNearbyRadiusKm,
      stayStarFilter,
      setStayStarFilter,
      deviceGeocodeLabel,
      setDeviceGeocodeLabel,
      deviceLocationLoading,
      setDeviceLocationLoading,
    }),
    [
      destinationId,
      tripStart,
      tripEnd,
      setTripRange,
      maxPricePerNight,
      minRating,
      tripStatus,
      locationEnabled,
      userCoords,
      nearbyOnly,
      nearbyRadiusKm,
      stayStarFilter,
      deviceGeocodeLabel,
      deviceLocationLoading,
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip(): TripState {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}
