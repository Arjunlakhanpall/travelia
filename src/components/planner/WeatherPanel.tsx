import { format, parseISO } from 'date-fns';
import { CloudSun, Droplets, Loader2 } from 'lucide-react';
import type { WeatherDay } from '../../types';

interface Props {
  days: WeatherDay[];
  loading: boolean;
  error: string | null;
  cityName: string;
  tripDayLabels: string[];
}

export default function WeatherPanel({
  days,
  loading,
  error,
  cityName,
  tripDayLabels,
}: Props) {
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1a1a1a] flex items-center gap-2">
            <CloudSun className="h-5 w-5 text-[#00aa6c]" />
            Weather outlook
          </h2>
          <p className="text-sm text-gray-600 mt-0.5">Live forecast for {cityName}</p>
        </div>
        {loading && <Loader2 className="h-5 w-5 animate-spin text-[#00aa6c] shrink-0" />}
      </div>

      {error && (
        <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mb-3">{error}</p>
      )}

      {!loading && !error && days.length === 0 && (
        <p className="text-sm text-gray-500">Select trip dates to align forecasts with your stay.</p>
      )}

      <div className="flex gap-3 overflow-x-auto pb-1 snap-x">
        {days.map((d) => {
          const iso = parseISO(d.date);
          const label = format(iso, 'EEE');
          const onTrip = tripDayLabels.includes(d.date);
          return (
            <div
              key={d.date}
              className={[
                'snap-start shrink-0 w-[104px] rounded-xl border px-3 py-3 text-center',
                onTrip
                  ? 'border-[#00aa6c]/50 bg-emerald-50/80 shadow-sm'
                  : 'border-gray-100 bg-gray-50/50',
              ].join(' ')}
            >
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <p className="text-xs text-gray-400">{format(iso, 'MMM d')}</p>
              <p className="mt-2 text-lg font-semibold text-[#1a1a1a]">
                {d.tempMax}°
                <span className="text-sm font-normal text-gray-500"> / {d.tempMin}°</span>
              </p>
              <p className="mt-1 text-[11px] text-gray-600 leading-tight flex items-center justify-center gap-1">
                <Droplets className="h-3 w-3 shrink-0 opacity-60" />
                {d.label}
              </p>
              {onTrip && (
                <span className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-wide text-[#00aa6c]">
                  Trip
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
