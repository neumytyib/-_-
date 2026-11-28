import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  RefreshCw,
} from 'lucide-react';
import { BookOriginRect, WorkItem } from '../types';

interface InteractiveDiscoveryCardProps {
  works: WorkItem[];
  readChaptersByBook: Record<string, string[]>;
  onSelectWork: (work: WorkItem, originRect?: BookOriginRect) => void;
  onToggleBookmark?: (workId: string) => void;
}

type MoodOption = 'quiet' | 'inspiration' | 'mystery' | 'quick';

const MOOD_OPTIONS: Array<{
  id: MoodOption;
  label: string;
  match: (w: WorkItem) => boolean;
}> = [
  {
    id: 'quiet',
    label: 'Тихий вечір',
    match: (w) =>
      w.tags.some((t) => ['#тиша', '#осінь', '#дім', '#спогади'].includes(t)),
  },
  {
    id: 'inspiration',
    label: 'Натхнення',
    match: (w) => w.kind === 'article' || w.tags.includes('#весна'),
  },
  {
    id: 'mystery',
    label: 'Історія з загадкою',
    match: (w) =>
      w.kind === 'book' &&
      (w.genre === 'Детективи' || w.genre === 'Фентезі' || w.genre === 'Романи'),
  },
  {
    id: 'quick',
    label: 'На 5 хвилин',
    match: (w) => w.kind === 'poem' || w.kind === 'article',
  },
];

export const InteractiveDiscoveryCard: React.FC<InteractiveDiscoveryCardProps> = ({
  works,
  readChaptersByBook,
  onSelectWork,
  onToggleBookmark,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodOption>('quiet');
  const [pickOffset, setPickOffset] = useState(0);
  const pickCardRef = useRef<HTMLDivElement>(null);
  const continueCardRef = useRef<HTMLDivElement>(null);

  const published = useMemo(() => works.filter((w) => !w.isDraft), [works]);

  const inProgressBook = useMemo(() => {
    const books = published.filter(
      (w) => w.kind === 'book' && w.chapters && w.chapters.length > 0,
    );
    for (const book of books) {
      const readIds = readChaptersByBook[book.id] || [];
      const readCount = book.chapters!.filter((c) => readIds.includes(c.id)).length;
      if (readCount > 0 && readCount < book.chapters!.length) {
        const nextChapter =
          book.chapters!.find((c) => !readIds.includes(c.id)) || book.chapters![0];
        return {
          book,
          readCount,
          total: book.chapters!.length,
          nextChapter,
        };
      }
    }
    return null;
  }, [published, readChaptersByBook]);

  const moodMatches = useMemo(() => {
    const option = MOOD_OPTIONS.find((m) => m.id === selectedMood) || MOOD_OPTIONS[0];
    const filtered = published.filter(option.match);
    return filtered.length > 0 ? filtered : published;
  }, [published, selectedMood]);

  const currentPick =
    moodMatches.length > 0 ? moodMatches[pickOffset % moodMatches.length] : null;

  const pickKindLabel = currentPick
    ? currentPick.kind === 'poem'
      ? 'Вірш'
      : currentPick.kind === 'article'
        ? 'Стаття'
        : currentPick.genre || 'Книга'
    : '';

  return (
    <section className="mb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Interactive Mood Picker */}
      <div
        className={`interactive-card rounded-2xl border bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 ${
          inProgressBook ? 'lg:col-span-7' : 'lg:col-span-12'
        }`}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[var(--accent)] border border-[var(--border-hairline)]">
              <Compass className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Що почитати зараз
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MOOD_OPTIONS.map((mood) => {
              const active = selectedMood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => {
                    setSelectedMood(mood.id);
                    setPickOffset(0);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-[var(--tag-bg)] text-[var(--tag-text)] border border-[var(--accent)]/40'
                      : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mood.label}
                </button>
              );
            })}
          </div>
        </div>

        {currentPick && (
          <div
            ref={pickCardRef}
            className="overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 p-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              {currentPick.coverImage ? (
                <img
                  src={currentPick.coverImage}
                  alt={currentPick.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-16 w-12 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
                />
              ) : (
                <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                  <BookOpen className="h-4 w-4" />
                </div>
              )}

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--tag-text)]">{pickKindLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{currentPick.authorName}</span>
                </div>
                <div className="font-serif-display text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
                  {currentPick.title}
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                  {currentPick.excerpt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => setPickOffset((prev) => prev + 1)}
                title="Показати інший твір"
                aria-label="Підібрати інший твір"
                className="group flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" />
              </button>

              {onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(currentPick.id)}
                  title={currentPick.isBookmarked ? 'У закладках' : 'Зберегти'}
                  aria-label={
                    currentPick.isBookmarked
                      ? `Прибрати «${currentPick.title}» із закладок`
                      : `Зберегти «${currentPick.title}»`
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all active:scale-95 cursor-pointer ${
                    currentPick.isBookmarked
                      ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${currentPick.isBookmarked ? 'fill-current animate-icon-pop' : ''}`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const r = pickCardRef.current?.getBoundingClientRect();
                  onSelectWork(
                    currentPick,
                    r ? { left: r.left, top: r.top, width: r.width, height: r.height } : undefined,
                  );
                }}
                className="group inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Читати</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Continue Reading Card (when user has an in-progress book) */}
      {inProgressBook && (
        <div
          ref={continueCardRef}
          className="interactive-card lg:col-span-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[var(--accent)] border border-[var(--border-hairline)]">
                <Clock className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Продовжити читання
              </h2>
            </div>
            <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
              {inProgressBook.readCount} з {inProgressBook.total} розд.
            </span>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              {inProgressBook.book.coverImage ? (
                <img
                  src={inProgressBook.book.coverImage}
                  alt={inProgressBook.book.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-14 w-10 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                />
              ) : (
                <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                  <BookOpen className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="font-serif-display text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
                  {inProgressBook.book.title}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  Далі: {inProgressBook.nextChapter.title}
                </div>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#D89A4E] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    (inProgressBook.readCount / inProgressBook.total) * 100,
                  )}%`,
                }}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const r = continueCardRef.current?.getBoundingClientRect();
                  onSelectWork(
                    inProgressBook.book,
                    r ? { left: r.left, top: r.top, width: r.width, height: r.height } : undefined,
                  );
                }}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Повернутися до книги</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
