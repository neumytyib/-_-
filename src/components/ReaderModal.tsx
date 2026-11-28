import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Heart,
  PauseCircle,
  Pencil,
  Share2,
  Type,
  X,
} from 'lucide-react';
import { BookOriginRect, WorkComment, WorkItem } from '../types';
import { getBookRatingSummary, getBookStatusLabel } from '../utils/bookRating';
import { AnnotatableProse } from './AnnotatableProse';
import { CommentsSection } from './CommentsSection';
import { StarRating } from './StarRating';
import { TiltBookCover } from './TiltBookCover';

interface ReaderModalProps {
  work: WorkItem | null;
  comments: WorkComment[];
  userRating?: number;
  currentUserId?: string;
  currentUserName?: string;
  onEditCollection?: (collection: WorkItem) => void;
  onRateBook?: (workId: string, rating: number) => void;
  onStartBookReading?: (work: WorkItem, originRect?: BookOriginRect) => void;
  onClose: () => void;
  onToggleLike: (workId: string) => void;
  onToggleBookmark: (workId: string) => void;
  onShareToChat: (work: WorkItem) => void;
  onAddComment: (
    workId: string,
    payload: { text: string; quoteExcerpt?: string },
  ) => void;
}

export const ReaderModal: React.FC<ReaderModalProps> = ({
  work,
  comments,
  userRating = 0,
  currentUserId,
  currentUserName,
  onEditCollection,
  onRateBook,
  onStartBookReading,
  onClose,
  onToggleLike,
  onToggleBookmark,
  onShareToChat,
  onAddComment,
}) => {
  const [pendingExcerpt, setPendingExcerpt] = useState<string | null>(null);
  const [focusedCommentId, setFocusedCommentId] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [serifMode, setSerifMode] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const commentsSectionRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bookCoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPendingExcerpt(null);
    setFocusedCommentId(null);
    setScrollProgress(0);
    setSerifMode(work?.kind === 'poem');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [work?.id, work?.kind]);

  useEffect(() => {
    if (!work) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [work, onClose]);

  const sampleExcerpts = useMemo(() => {
    if (!work) return [];
    if (work.articleBlocks && work.articleBlocks.length > 0) {
      return work.articleBlocks
        .filter((b) => b.type === 'paragraph' || b.type === 'quote')
        .map((b) => b.content.trim())
        .filter((s) => s.length >= 10);
    }
    return work.body
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10);
  }, [work]);

  if (!work) return null;

  const kindLabel =
    work.kind === 'poem'
      ? 'Вірш'
      : work.kind === 'article'
        ? 'Стаття'
        : work.isPoetryCollection
          ? 'Збірка віршів'
          : work.genre || 'Книга';

  const excerptReviews = comments.filter((c) => Boolean(c.quoteExcerpt));

  const handleSelectExcerpt = (excerpt: string) => {
    setPendingExcerpt(excerpt);
    setTimeout(() => {
      commentsSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const handleHighlightClick = (commentId: string) => {
    setFocusedCommentId(commentId);
    commentsSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 10) {
      setScrollProgress(0);
      return;
    }
    setScrollProgress(Math.min(1, Math.max(0, el.scrollTop / max)));
  };

  const isBook = work.kind === 'book';
  const bookChaptersCount = work.chapters?.length || 1;
  const bookTotalWords = work.chapters
    ? work.chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0)
    : work.body.trim().split(/\s+/).filter(Boolean).length;
  const bookReadMins = Math.max(1, Math.round(bookTotalWords / 160));
  const bookRating = isBook ? getBookRatingSummary(work, userRating) : null;
  const bookStatusLabel = getBookStatusLabel(work.bookStatus);
  const spineBg = work.bookSpineColor || '#3D3B46';
  const accentText = work.bookAccentColor || '#E3E4F5';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-ui-enter relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_24px_56px_rgba(0,0,0,0.75)]">
        {/* Reading Progress Bar */}
        {!isBook && (
          <div className="h-[3px] w-full bg-transparent overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[var(--accent)] via-[#D97724] to-[#E8AF52] origin-left transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}

        {/* Top Close Bar & Typography Controls */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] min-w-0">
            <span className="font-semibold text-[var(--tag-text)]">{kindLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{work.publishedAt}</span>
            {isBook ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">
                  {bookChaptersCount} {work.isPoetryCollection ? 'вірш.' : 'розд.'}
                </span>
              </>
            ) : (
              work.readTime && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums shrink-0">≈ {work.readTime}</span>
                </>
              )
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isBook && (
              <div className="hidden sm:inline-flex items-center gap-0.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setFontScale((prev) =>
                      prev === 'lg' ? 'md' : prev === 'md' ? 'sm' : 'sm',
                    )
                  }
                  disabled={fontScale === 'sm'}
                  title="Зменшити текст"
                  aria-label="Зменшити розмір шрифту"
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  А−
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFontScale((prev) =>
                      prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'lg',
                    )
                  }
                  disabled={fontScale === 'lg'}
                  title="Збільшити текст"
                  aria-label="Збільшити розмір шрифту"
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  А+
                </button>
                <button
                  type="button"
                  onClick={() => setSerifMode((prev) => !prev)}
                  title="Перемкнути книжковий шрифт"
                  aria-label="Перемкнути книжковий шрифт"
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    serifMode
                      ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Type className="h-3 w-3" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити вікно"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="overflow-y-auto px-6 sm:px-9 py-7 space-y-6"
        >
          {isBook ? (
            <div className="space-y-6">
              {/* Book Cover + Core Details */}
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div
                  ref={bookCoverRef}
                  className="w-36 sm:w-44 shrink-0 mx-auto sm:mx-0"
                >
                  <TiltBookCover
                    title={work.title}
                    authorName={work.authorName}
                    genre={work.isPoetryCollection ? 'Збірка віршів' : work.genre}
                    coverImage={work.coverImage}
                    spineColor={spineBg}
                    accentColor={accentText}
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  {/* Status */}
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {work.bookStatus === 'completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : work.bookStatus === 'abandoned' ? (
                      <PauseCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                    )}
                    <span>Статус:</span>
                    <span className="text-[var(--text-primary)]">{bookStatusLabel}</span>
                  </div>

                  <h2
                    id="reader-title"
                    className="font-serif-display text-2xl sm:text-3xl font-semibold leading-tight text-[var(--text-primary)] text-balance"
                  >
                    {work.title}
                  </h2>

                  <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[11px] font-semibold text-[var(--tag-text)]">
                      {work.authorInitial}
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {work.authorName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>
                      {bookChaptersCount} {work.isPoetryCollection ? 'вірш.' : 'розд.'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{bookTotalWords} слів</span>
                    <span aria-hidden="true">·</span>
                    <span>≈ {bookReadMins} хв читання</span>
                  </div>

                  {bookRating && (
                    <div className="pt-2 border-t border-[var(--border-hairline)]">
                      <StarRating
                        average={bookRating.average}
                        count={bookRating.count}
                        userRating={bookRating.userRating}
                        onRate={(rating) => onRateBook?.(work.id, rating)}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Annotation / Description */}
              <div className="pt-5 border-t border-[var(--border-hairline)] space-y-2.5">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                  Анотація
                </h3>
                <p className="text-[15px] sm:text-base leading-relaxed text-[var(--text-primary)]">
                  {work.excerpt}
                </p>

                {work.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-[var(--tag-text)]">
                    {work.tags.map((tag, idx) => (
                      <React.Fragment key={tag}>
                        <span className="font-medium">{tag}</span>
                        {idx < work.tags.length - 1 && (
                          <span aria-hidden="true" className="text-[var(--text-secondary)]">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : work.kind === 'poem' && work.coverImage ? (
            <>
              <div className="relative -mx-6 sm:-mx-9 -mt-7 overflow-hidden border-b border-[var(--border-hairline)] px-6 sm:px-9 py-8 sm:py-10 space-y-6">
                <img
                  src={work.coverImage}
                  alt={work.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#160F0A]/58 via-[#18110B]/74 to-[#160F0A]/90"
                />

                <div className="relative z-10 space-y-6">
                  <div>
                    <h2
                      id="reader-title"
                      className="font-serif-display text-3xl sm:text-4xl font-semibold leading-tight text-[#FDFDFF] text-balance drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                    >
                      {work.title}
                    </h2>

                    {work.subtitle && (
                      <p className="mt-2 text-base italic text-[#E8E8F2]/85">
                        {work.subtitle}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2 text-sm text-[#E8E8F2]/85">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[11px] font-semibold text-[#FDFDFF] backdrop-blur-xs">
                        {work.authorInitial}
                      </span>
                      <span className="font-medium text-[#FDFDFF]">{work.authorName}</span>
                    </div>
                  </div>

                  <AnnotatableProse
                    blocks={work.articleBlocks}
                    body={work.body}
                    isPoem={true}
                    fontScale={fontScale}
                    serifMode={serifMode}
                    onImageBackdrop={true}
                    reviews={excerptReviews}
                    onSelectExcerptForReview={handleSelectExcerpt}
                    onClickReviewHighlight={handleHighlightClick}
                  />

                  {work.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {work.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg bg-white/15 backdrop-blur-xs px-2.5 py-1 text-xs font-medium text-[#FDFDFF]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div ref={commentsSectionRef}>
                <CommentsSection
                  comments={comments}
                  allowGeneralComments={true}
                  pendingExcerpt={pendingExcerpt}
                  onClearPendingExcerpt={() => setPendingExcerpt(null)}
                  onAddComment={(payload) => onAddComment(work.id, payload)}
                  focusedCommentId={focusedCommentId}
                  sampleExcerpts={sampleExcerpts}
                  onPickSampleExcerpt={handleSelectExcerpt}
                />
              </div>
            </>
          ) : (
            <>
              {work.coverImage && (
                <div className="h-52 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                  <img
                    src={work.coverImage}
                    alt={work.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div>
                <h2
                  id="reader-title"
                  className="font-serif-display text-3xl sm:text-4xl font-semibold leading-tight text-[var(--text-primary)] text-balance"
                >
                  {work.title}
                </h2>

                {work.subtitle && (
                  <p className="mt-2 text-base italic text-[var(--text-secondary)]">
                    {work.subtitle}
                  </p>
                )}

                <div className="mt-3 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[11px] font-semibold text-[var(--tag-text)]">
                    {work.authorInitial}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {work.authorName}
                  </span>
                </div>
              </div>

              {/* Structured Article Blocks or Poem / Plain Text Body with Excerpt Selection */}
              <AnnotatableProse
                blocks={work.articleBlocks}
                body={work.body}
                isPoem={work.kind === 'poem'}
                fontScale={fontScale}
                serifMode={serifMode}
                reviews={excerptReviews}
                onSelectExcerptForReview={handleSelectExcerpt}
                onClickReviewHighlight={handleHighlightClick}
              />

              {work.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {work.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-[var(--tag-bg)] px-2.5 py-1 text-xs font-medium text-[var(--tag-text)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div ref={commentsSectionRef}>
                <CommentsSection
                  comments={comments}
                  allowGeneralComments={true}
                  pendingExcerpt={pendingExcerpt}
                  onClearPendingExcerpt={() => setPendingExcerpt(null)}
                  onAddComment={(payload) => onAddComment(work.id, payload)}
                  focusedCommentId={focusedCommentId}
                  sampleExcerpts={sampleExcerpts}
                  onPickSampleExcerpt={handleSelectExcerpt}
                />
              </div>
            </>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleLike(work.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
                work.isLiked
                  ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${work.isLiked ? 'fill-current animate-icon-pop' : ''}`}
              />
              <span className="tabular-nums">{work.likes}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(work.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
                work.isBookmarked
                  ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${work.isBookmarked ? 'fill-current animate-icon-pop' : ''}`}
              />
              <span>{work.isBookmarked ? 'Збережено' : 'Зберегти'}</span>
            </button>

            {isBook && (
              <button
                type="button"
                onClick={() => onShareToChat(work)}
                title="Поділитися в чаті"
                aria-label="Поділитися в чаті"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Поділитися</span>
              </button>
            )}

            {work.isPoetryCollection &&
              onEditCollection &&
              (work.authorId === currentUserId ||
                work.authorName === currentUserName) && (
                <button
                  type="button"
                  onClick={() => onEditCollection(work)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Редагувати збірку</span>
                </button>
              )}
          </div>

          {isBook ? (
            <button
              type="button"
              onClick={() => {
                const rect = bookCoverRef.current?.getBoundingClientRect();
                onStartBookReading?.(
                  work,
                  rect
                    ? {
                        left: rect.left,
                        top: rect.top,
                        width: rect.width,
                        height: rect.height,
                      }
                    : undefined,
                );
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              <span>Читати</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onShareToChat(work)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Поділитися в чаті</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
