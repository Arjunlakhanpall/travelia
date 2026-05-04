import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface Props {
  start: Date | null;
  end: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
}

export default function CalendarPanel({ start, end, onChange }: Props) {
  const [cursor, setCursor] = useState(() => start ?? new Date());

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const lead = monthStart.getDay();
  const padding = Array.from({ length: lead }, (_, i) => (
    <div key={`pad-${i}`} className="min-h-10" />
  ));

  function inRange(d: Date): boolean {
    if (!start || !end) return false;
    const lo = isBefore(start, end) ? start : end;
    const hi = isAfter(start, end) ? start : end;
    return !isBefore(d, lo) && !isAfter(d, hi);
  }

  function handleDayClick(d: Date) {
    if (!start || (start && end)) {
      onChange(d, null);
      return;
    }
    if (isSameDay(d, start)) {
      onChange(d, d);
      return;
    }
    if (isBefore(d, start)) {
      onChange(d, start);
      return;
    }
    onChange(start, d);
  }

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="font-display text-lg font-semibold text-[#1a1a1a]">Trip dates</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            className="rounded-lg p-2 hover:bg-black/5 text-gray-700"
            onClick={() => setCursor((c) => subMonths(c, 1))}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            className="rounded-lg p-2 hover:bg-black/5 text-gray-700"
            onClick={() => setCursor((c) => addMonths(c, 1))}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <p className="text-center font-semibold text-[#1a1a1a] mb-3">{format(cursor, 'MMMM yyyy')}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500 mb-2">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {padding}
        {days.map((d) => {
          const isStart = start && isSameDay(d, start);
          const isEnd = end && isSameDay(d, end);
          const range = inRange(d);
          const muted = !isSameMonth(d, cursor);
          return (
            <button
              key={d.toISOString()}
              type="button"
              disabled={muted}
              onClick={() => handleDayClick(d)}
              className={[
                'min-h-10 rounded-lg text-sm font-medium transition-colors relative',
                muted ? 'opacity-0 pointer-events-none' : '',
                range || isStart || isEnd ? 'bg-emerald-50 text-[#008f5a]' : 'hover:bg-black/[0.04]',
                isStart || isEnd ? 'ring-2 ring-[#00aa6c] ring-offset-1 font-semibold' : '',
              ].join(' ')}
            >
              {format(d, 'd')}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-gray-600 leading-relaxed">
        Tap a start date, then an end date. Your weather strip and itinerary below follow this range.
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
          Start: {start ? format(start, 'MMM d, yyyy') : '—'}
        </span>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
          End: {end ? format(end, 'MMM d, yyyy') : '—'}
        </span>
      </div>
    </section>
  );
}
