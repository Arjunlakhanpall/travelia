export type TripStatus = 'planning' | 'booked' | 'traveling' | 'completed';

export interface City {
  id: string;
  name: string;
  country: string;
  state?: string;
  latitude: number;
  longitude: number;
  tagline: string;
}

export interface Hotel {
  id: string;
  cityId: string;
  name: string;
  pricePerNight: number;
  rating: number;
  reviewCount: number;
  /** Editorial stock photo — illustrative; not necessarily the exact property. */
  imageUrl: string;
  imageGradient: string;
  amenities: string[];
  neighborhood: string;
  latitude: number;
  longitude: number;
  starsOsm?: number | null;
  stayKind?: string;
  osmUrl?: string;
}

export interface Place {
  id: string;
  cityId: string;
  name: string;
  category: string;
  rating: number;
  reviewCount: number;
  estimatedDurationHours: number;
  latitude: number;
  longitude: number;
  description: string;
  osmUrl?: string;
}

export type StayStarFilter = 'all' | 'unrated' | 'three' | 'four' | 'five';

export interface WeatherDay {
  date: string;
  tempMin: number;
  tempMax: number;
  code: number;
  label: string;
}
