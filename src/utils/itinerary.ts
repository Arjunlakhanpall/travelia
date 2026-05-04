import { addDays, differenceInCalendarDays, format } from 'date-fns';
import type { Hotel, Place } from '../types';

export interface DayPlan {
  dateLabel: string;
  morning: Place;
  afternoon: Place;
  evening: Place;
}

export function buildItinerary(
  start: Date,
  end: Date,
  places: Place[],
  maxDays = 7,
): DayPlan[] {
  const total = differenceInCalendarDays(end, start) + 1;
  const span = Math.min(Math.max(total, 1), maxDays);
  const sorted = [...places].sort((a, b) => b.rating - a.rating);
  if (sorted.length < 3) return [];

  const out: DayPlan[] = [];
  let pi = 0;
  for (let d = 0; d < span; d++) {
    const day = addDays(start, d);
    const morning = sorted[pi % sorted.length];
    pi++;
    const afternoon = sorted[pi % sorted.length];
    pi++;
    const evening = sorted[pi % sorted.length];
    pi++;
    out.push({
      dateLabel: format(day, 'EEE, MMM d'),
      morning,
      afternoon,
      evening,
    });
  }
  return out;
}

export function pickHotelForBudget(hotels: Hotel[], maxPerNight: number): Hotel | null {
  const fits = hotels.filter((h) => h.pricePerNight <= maxPerNight);
  if (!fits.length) return null;
  return [...fits].sort((a, b) => b.rating - a.rating)[0];
}
