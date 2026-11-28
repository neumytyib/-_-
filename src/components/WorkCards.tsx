import React, { useRef, useState } from 'react';
import { Bookmark, BookOpen, Feather, FileText, Heart } from 'lucide-react';
import { BookOriginRect, WorkItem } from '../types';

interface WorkCardProps {
  item: WorkItem;
  onSelect: (item: WorkItem, originRect?: BookOriginRect) => void;
  onToggleLike?: (workId: string) => void;
  onToggleBookmark?: (workId: string) => void;
  compact?: boolean;
  rank?: number;
}

const QuickCardActions: React.FC<{
  item: WorkItem;
  onToggleLike?: (workId: string) => void;
  onToggleBookmark?: (workId: string) => void;
  onDarkBackdrop?: boolean;
}> = ({ item, onToggleLike, onToggleBookmark, onDarkBackdrop = false }) => {
  if (!onToggleLike && !onToggleBookmark) return null;

  return (
    <div
      className={`absolute top-2.5 right-2.5 z-20 flex items-center gap-1 transition-opacity duration-150 ${
        item.isLiked || item.isBookmarked
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
      }`}
    >
      {onToggleLike && (
        <button
          type="button"
          onClick={() => onToggleLike(item.id)}
          aria-label={
            item.isLiked ? `Прибрати вподобання з «${item.title}»` : `Вподобати «${item.title}»`
          }
          title={item.isLiked ? 'Прибрати вподобання' : 'Вподобати'}
          className={`flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-xs transition-transform active:scale-90 hover:scale-105 cursor-pointer ${
            item.isLiked
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
              : onDarkBackdrop
                ? 'border-amber-200/25 bg-[#1B120C]/55 text-[#FFF8EF] hover:bg-[#1B120C]/75 hover:border-amber-200/45'
                : 'border-[var(--border-hairline)] bg-[var(--bg-card)]/92 text-[var(--text-primary)] hover:border-[var(--accent)]'
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${item.isLiked ? 'fill-current animate-icon-pop' : ''}`}
          />
        </button>
      )}

      {onToggleBookmark && (
        <button
          type="button"
          onClick={() => onToggleBookmark(item.id)}
          aria-label={
            item.isBookmarked ? `Прибрати «${item.title}» із закладок` : `Зберегти «${item.title}»`
          }
          title={item.isBookmarked ? 'У закладках' : 'Зберегти'}
          className={`flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-xs transition-transform active:scale-90 hover:scale-105 cursor-pointer ${
            item.isBookmarked
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
              : onDarkBackdrop
                ? 'border-amber-200/25 bg-[#1B120C]/55 text-[#FFF8EF] hover:bg-[#1B120C]/75 hover:border-amber-200/45'
                : 'border-[var(--border-hairline)] bg-[var(--bg-card)]/92 text-[var(--text-primary)] hover:border-[var(--accent)]'
          }`}
        >
          <Bookmark
            className={`h-3.5 w-3.5 ${item.isBookmarked ? 'fill-current animate-icon-pop' : ''}`}
          />
        </button>
      )}
    </div>
  );
};

export const ArticleCard: React.FC<WorkCardProps> = ({
  item,
  onSelect,
  onToggleLike,
  onToggleBookmark,
}) => {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setSpot(null)}
      className="interactive-card group relative snap-start shrink-0 w-[268px] sm:w-[288px] flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] hover:scale-[1.02] active:scale-[0.99] will-change-transform"
    >
      {spot && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
          style={{
            background: `radial-gradient(220px circle at ${spot.x}px ${spot.y}px, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)`,
          }}
        />
      )}

      <QuickCardActions
        item={item}
        onToggleLike={onToggleLike}
        onToggleBookmark={onToggleBookmark}
      />

      <button
        type="button"
        onClick={() => onSelect(item)}
        className="flex flex-1 flex-col text-left cursor-pointer"
      >
        <div className="relative h-32 w-full overflow-hidden bg-[var(--bg-subtle)]">
          {item.coverImage ? (
            <img
              src={item.coverImage}
              alt={item.title}
              referrerPolicy="no-referrer"
              draggable={false}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
              <FileText className="h-7 w-7 opacity-40" />
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
          />
          <span className="absolute left-3 bottom-2.5 inline-flex items-center rounded-md bg-[var(--tag-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--tag-text)]">
            Стаття
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4 w-full">
          <h3 className="font-serif-display text-[19px] font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--accent)] transition-colors">
            {item.title}
          </h3>

          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[10px] font-semibold text-[var(--tag-text)]">
              {item.authorInitial}
            </span>
            <span className="truncate">{item.authorName}</span>
            {item.readTime && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 tabular-nums">{item.readTime}</span>
              </>
            )}
          </div>
        </div>
      </button>
    </div>
  );
};

export const PoemCard: React.FC<WorkCardProps> = ({
  item,
  onSelect,
  onToggleLike,
  onToggleBookmark,
  rank,
}) => {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setSpot(null)}
      className="interactive-card group snap-start shrink-0 w-[256px] sm:w-[272px] h-[276px] relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] hover:scale-[1.02] active:scale-[0.99] will-change-transform"
    >
      <QuickCardActions
        item={item}
        onToggleLike={onToggleLike}
        onToggleBookmark={onToggleBookmark}
        onDarkBackdrop={true}
      />

      <button
        type="button"
        onClick={() => onSelect(item)}
        className="relative h-full w-full text-left cursor-pointer"
      >
        {item.coverImage ? (
          <img
            src={item.coverImage}
            alt={item.title}
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <Feather className="h-8 w-8 opacity-30" />
          </div>
        )}

        {/* Warm espresso contrast scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/94 via-[#18110B]/62 to-[#18110B]/22"
        />

        {spot && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(200px circle at ${spot.x}px ${spot.y}px, color-mix(in srgb, var(--accent) 22%, rgba(235, 165, 85, 0.16)), transparent 70%)`,
            }}
          />
        )}

        <div className="relative z-10 flex h-full flex-col justify-end p-4">
          <div className="mb-2">
            <span className="inline-flex items-center rounded-md bg-[var(--tag-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--tag-text)] tabular-nums">
              {rank ? `№ ${rank} · Вірш` : 'Вірш'}
            </span>
          </div>

          <h3 className="font-serif-display text-[22px] font-semibold leading-tight text-[#FDFDFF] line-clamp-2">
            {item.title}
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#E8E8F2]/85 line-clamp-2">
            {item.excerpt}
          </p>

          <div className="mt-3 pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-[#E8E8F2]/85">
            <span className="truncate font-medium">{item.authorName}</span>
            {rank ? (
              <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                <Heart className="h-3 w-3" />
                <span>{item.likes}</span>
              </span>
            ) : (
              <span className="shrink-0 tabular-nums">{item.publishedAt}</span>
            )}
          </div>
        </div>
      </button>
    </div>
  );
};

export const BookCard: React.FC<WorkCardProps> = ({
  item,
  onSelect,
  onToggleBookmark,
}) => {
  const coverRef = useRef<HTMLDivElement>(null);
  const spineBg = item.bookSpineColor || '#3D3B46';
  const accentText = item.bookAccentColor || '#E3E4F5';

  const handleOpenBook = () => {
    const rect = coverRef.current?.getBoundingClientRect();
    onSelect(
      item,
      rect
        ? {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }
        : undefined,
    );
  };

  return (
    <div className="group relative snap-start shrink-0 w-[150px] sm:w-[162px] flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.985] will-change-transform">
      {onToggleBookmark && (
        <button
          type="button"
          onClick={() => onToggleBookmark(item.id)}
          aria-label={
            item.isBookmarked ? `Прибрати «${item.title}» із закладок` : `Зберегти «${item.title}»`
          }
          title={item.isBookmarked ? 'У закладках' : 'Зберегти книгу'}
          className={`absolute top-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-xs transition-all active:scale-90 hover:scale-105 cursor-pointer ${
            item.isBookmarked
              ? 'opacity-100 border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 border-amber-200/25 bg-[#1B120C]/55 text-[#FFF8EF] hover:bg-[#1B120C]/75'
          }`}
        >
          <Bookmark
            className={`h-3.5 w-3.5 ${item.isBookmarked ? 'fill-current animate-icon-pop' : ''}`}
          />
        </button>
      )}

      <button
        type="button"
        onClick={handleOpenBook}
        className="flex flex-col text-left cursor-pointer w-full"
      >
        <div
          ref={coverRef}
          className="relative aspect-[3/4.3] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] p-3.5 flex flex-col justify-between transition-all duration-200 group-hover:border-[var(--accent)]/75 group-hover:shadow-md dark:group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.58)]"
          style={{ backgroundColor: spineBg }}
        >
          {item.coverImage && (
            <>
              <img
                src={item.coverImage}
                alt={item.title}
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/88 via-[#18110B]/38 to-[#18110B]/22"
              />
            </>
          )}

          {/* Subtle book spine groove */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-2.5 w-px bg-white/15"
          />
          <div className="relative z-10 pl-2 flex items-center justify-between">
            <span
              className="text-[10px] font-medium tracking-wider uppercase opacity-90"
              style={{ color: accentText }}
            >
              {item.isPoetryCollection ? 'Збірка віршів' : item.genre || 'Книга'}
            </span>
            <BookOpen className="h-3.5 w-3.5 opacity-70" style={{ color: accentText }} />
          </div>

          <div className="relative z-10 pl-2 my-auto">
            <h3
              className="font-serif-display text-lg font-semibold leading-snug line-clamp-3"
              style={{ color: '#FDFDFF' }}
            >
              {item.title}
            </h3>
          </div>

          <div
            className="relative z-10 pl-2 text-[11px] opacity-90 truncate"
            style={{ color: accentText }}
          >
            {item.authorName}
          </div>
        </div>

        <div className="mt-2.5 px-0.5 w-full">
          <div className="font-serif-display text-base font-semibold leading-tight text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
            {item.title}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
            {item.isPoetryCollection && item.chapters?.length
              ? `${item.authorName} · ${item.chapters.length} вірш.`
              : item.authorName}
          </div>
        </div>
      </button>
    </div>
  );
};
