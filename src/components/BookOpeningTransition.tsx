import React from 'react';
import { BookOpen } from 'lucide-react';
import { BookOriginRect, WorkItem } from '../types';

interface BookOpeningTransitionProps {
  book: WorkItem | null;
  originRect?: BookOriginRect | null;
}

const FLIPPING_PAGES = [
  { delayMs: 180, lines: ['86%', '94%', '78%', '90%', '64%'] },
  { delayMs: 360, lines: ['92%', '74%', '96%', '84%', '52%'] },
  { delayMs: 540, lines: ['80%', '90%', '86%', '72%', '68%'] },
  { delayMs: 720, lines: ['94%', '82%', '88%', '76%', '58%'] },
];

export const BookOpeningTransition: React.FC<BookOpeningTransitionProps> = ({
  book,
  originRect,
}) => {
  if (!book) return null;

  const spineBg = book.bookSpineColor || '#3D3B46';
  const accentText = book.bookAccentColor || '#E3E4F5';
  const firstChapterTitle =
    book.chapters && book.chapters.length > 0
      ? book.chapters[0].title
      : 'Сторінка читання';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  const baseWidth = Math.min(250, vw * 0.56);
  const baseHeight = baseWidth * (4.3 / 3);
  const isWide = vw >= 640;
  const maxHalfWidth = isWide ? vw * 0.42 : vw * 0.62;

  const startX = originRect
    ? originRect.left + originRect.width / 2 - vw / 2
    : 0;
  const startY = originRect
    ? originRect.top + originRect.height / 2 - vh / 2
    : 0;
  const rawStartScale = originRect
    ? Math.min(originRect.width / baseWidth, originRect.height / baseHeight)
    : 0.72;
  const startScale = Math.max(0.32, Math.min(1.25, rawStartScale));

  const endScale = Math.max(
    1.15,
    Math.min(maxHalfWidth / baseWidth, (vh * 0.74) / baseHeight, 1.88),
  );
  const openShiftX = isWide
    ? baseWidth * endScale * 0.48
    : baseWidth * endScale * 0.16;

  const cssVars = {
    width: `${baseWidth}px`,
    height: `${baseHeight}px`,
    perspective: '1500px',
    '--book-start-x': `${startX}px`,
    '--book-start-y': `${startY}px`,
    '--book-start-scale': `${startScale}`,
    '--book-open-shift-x': `${openShiftX}px`,
    '--book-end-scale': `${endScale}`,
  } as React.CSSProperties;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
    >
      <div className="animate-book-overlay absolute inset-0 bg-[var(--bg-canvas)]/84 backdrop-blur-sm" />
      <div className="animate-book-body relative z-10" style={cssVars}>
        {/* Base Inner Page (Right Side Revealed Under Flipping Pages) */}
        <div className="absolute inset-0 rounded-r-2xl rounded-l-md border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_24px_56px_rgba(0,0,0,0.75)] p-5 flex flex-col justify-between overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/15 via-black/5 to-transparent dark:from-black/45 dark:via-black/15" />

          <div className="relative z-10 pl-2 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              {book.genre || 'Книга'}
            </div>
            <h3 className="font-serif-display text-lg font-semibold leading-snug text-[var(--text-primary)] line-clamp-2">
              {book.title}
            </h3>
            <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
              {firstChapterTitle}
            </p>
          </div>

          <div className="relative z-10 pl-2 space-y-2 opacity-55 my-auto">
            <div className="h-1.5 w-11/12 rounded-full bg-[var(--border-hairline)]" />
            <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)]" />
            <div className="h-1.5 w-9/12 rounded-full bg-[var(--border-hairline)]" />
            <div className="h-1.5 w-10/12 rounded-full bg-[var(--border-hairline)]" />
            <div className="h-1.5 w-7/12 rounded-full bg-[var(--border-hairline)]" />
          </div>

          <div className="relative z-10 pl-2 text-[11px] text-[var(--text-secondary)] truncate">
            {book.authorName}
          </div>
        </div>

        {/* Sequential Flipping Pages While Book Enlarges */}
        {FLIPPING_PAGES.map((page, index) => (
          <div
            key={index}
            className="animate-book-leaf absolute inset-y-1 right-1 left-1 rounded-r-xl rounded-l-sm border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-md p-4 flex flex-col justify-center gap-2.5 overflow-hidden"
            style={{
              animationDelay: `${page.delayMs}ms`,
              zIndex: 20 - index,
            }}
          >
            {/* Front face of turning page */}
            <div
              className="absolute inset-0 p-5 flex flex-col justify-between bg-[var(--bg-card)]"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/10 to-transparent dark:from-black/35" />
              <div className="pl-2 text-[10px] font-medium text-[var(--text-secondary)] opacity-70 tabular-nums">
                Розділ {index + 1}
              </div>
              <div className="pl-2 space-y-2.5 opacity-65 my-auto">
                {page.lines.map((w, lineIdx) => (
                  <div
                    key={lineIdx}
                    className="h-1.5 rounded-full bg-[var(--border-hairline)]"
                    style={{ width: w }}
                  />
                ))}
              </div>
              <div className="pl-2 text-[10px] text-[var(--text-secondary)] opacity-55 tabular-nums">
                {index + 1}
              </div>
            </div>

            {/* Back face of turning page */}
            <div
              className="absolute inset-0 bg-[var(--bg-subtle)]/90"
              style={{
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
              }}
            >
              <div className="h-full w-full bg-gradient-to-l from-black/10 to-transparent dark:from-black/30" />
            </div>
          </div>
        ))}

        {/* Hinged Front Book Cover */}
        <div
          className="animate-book-cover absolute inset-0 rounded-r-2xl rounded-l-md"
          style={{ zIndex: 30 }}
        >
          {/* Front Side of Cover */}
          <div
            className="absolute inset-0 overflow-hidden rounded-r-2xl rounded-l-md border border-[var(--border-hairline)] p-4 flex flex-col justify-between shadow-xl"
            style={{
              backgroundColor: spineBg,
              backfaceVisibility: 'hidden',
            }}
          >
            {book.coverImage && (
              <>
                <img
                  src={book.coverImage}
                  alt={book.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/88 via-[#18110B]/38 to-[#160F0A]/20" />
              </>
            )}

            <div className="absolute inset-y-0 left-3 w-px bg-white/15" />

            <div className="relative z-10 pl-2 flex items-center justify-between">
              <span
                className="text-[10px] font-medium uppercase tracking-wider opacity-90"
                style={{ color: accentText }}
              >
                {book.genre || 'Книга'}
              </span>
              <BookOpen className="h-4 w-4 opacity-75" style={{ color: accentText }} />
            </div>

            <div className="relative z-10 pl-2 my-auto">
              <div
                className="font-serif-display text-xl font-semibold leading-snug line-clamp-3"
                style={{ color: '#FDFDFF' }}
              >
                {book.title}
              </div>
            </div>

            <div
              className="relative z-10 pl-2 text-xs opacity-90 truncate"
              style={{ color: accentText }}
            >
              {book.authorName}
            </div>
          </div>

          {/* Inside Face of Front Cover */}
          <div
            className="absolute inset-0 rounded-l-2xl rounded-r-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] shadow-inner"
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
            }}
          >
            <div className="h-full w-full bg-gradient-to-l from-black/15 via-transparent to-transparent dark:from-black/40" />
          </div>
        </div>
      </div>
    </div>
  );
};
