import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  average: number;
  count: number;
  userRating: number;
  onRate: (rating: number) => void;
  compact?: boolean;
}

export const StarRating: React.FC<StarRatingProps> = ({
  average,
  count,
  userRating,
  onRate,
  compact = false,
}) => {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const displayedStars =
    hoveredStar !== null
      ? hoveredStar
      : userRating > 0
        ? userRating
        : Math.round(average);

  const ratingLabel =
    count > 0 ? `${average.toFixed(1)} (${count})` : 'Без оцінок';

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="inline-flex items-center gap-1"
          role="radiogroup"
          aria-label="Оцінка книги за 5-зірковою шкалою"
          onMouseLeave={() => setHoveredStar(null)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const isFilled = star <= displayedStars;
            const isUserSelected = userRating > 0 && star <= userRating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={userRating === star}
                aria-label={`Оцінити на ${star} з 5`}
                title={
                  userRating === star
                    ? `Прибрати оцінку (${star} з 5)`
                    : `Поставити ${star} з 5`
                }
                onMouseEnter={() => setHoveredStar(star)}
                onClick={() => onRate(userRating === star ? 0 : star)}
                className={`p-0.5 rounded-md transition-transform duration-150 hover:scale-115 active:scale-95 cursor-pointer ${
                  isFilled
                    ? isUserSelected || hoveredStar !== null
                      ? 'text-amber-500 dark:text-amber-400'
                      : 'text-amber-500/85 dark:text-amber-400/85'
                    : 'text-[var(--border-hairline)] hover:text-amber-400/70'
                }`}
              >
                <Star
                  className={`${compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'} ${
                    isFilled ? 'fill-current' : ''
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
          <span className="font-semibold text-[var(--text-primary)]">
            {count > 0 ? average.toFixed(1) : '—'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{count > 0 ? `${count} оцінок` : ratingLabel}</span>
        </div>
      </div>

      <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
        {hoveredStar !== null
          ? `Обрати оцінку: ${hoveredStar} з 5`
          : userRating > 0
            ? `Ваша оцінка: ${userRating} з 5`
            : 'Натисніть на зірочку, щоб оцінити книгу'}
      </div>
    </div>
  );
};
