import { Star } from 'lucide-react';

export default function RatingStars({
  value,
  reviewCount,
  compact,
}: {
  value: number;
  reviewCount?: number;
  compact?: boolean;
}) {
  const roundedToHalf = Math.round(value * 2) / 2;

  return (
    <div className={`flex flex-wrap items-center gap-1 ${compact ? 'text-xs' : 'text-sm'}`}>
      <span className="flex text-[#00aa6c]" aria-label={`${value} out of 5 stars`}>
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = roundedToHalf >= i + 1;
          return (
            <Star
              key={i}
              className={`h-4 w-4 ${filled ? 'fill-current' : 'fill-none opacity-25'}`}
              strokeWidth={filled ? 0 : 1.5}
            />
          );
        })}
      </span>
      <span className="font-semibold text-[#1a1a1a]">{value.toFixed(1)}</span>
      {reviewCount != null && reviewCount > 0 && (
        <span className="text-gray-500">
          ({reviewCount.toLocaleString()} reviews)
        </span>
      )}
    </div>
  );
}
