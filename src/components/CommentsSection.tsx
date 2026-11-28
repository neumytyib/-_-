import React, { useEffect, useState } from 'react';
import { Quote, Send, X } from 'lucide-react';
import { WorkComment } from '../types';

interface CommentsSectionProps {
  comments: WorkComment[];
  allowGeneralComments: boolean;
  pendingExcerpt: string | null;
  pendingChapterTitle?: string;
  onClearPendingExcerpt: () => void;
  onAddComment: (payload: { text: string; quoteExcerpt?: string }) => void;
  focusedCommentId?: string | null;
  sectionTitle?: string;
  excerptHint?: string;
  sampleExcerpts?: string[];
  onPickSampleExcerpt?: (excerpt: string) => void;
}

type CommentsTab = 'all' | 'comments' | 'reviews';

export const CommentsSection: React.FC<CommentsSectionProps> = ({
  comments,
  allowGeneralComments,
  pendingExcerpt,
  pendingChapterTitle,
  onClearPendingExcerpt,
  onAddComment,
  focusedCommentId,
  sectionTitle,
  excerptHint,
  sampleExcerpts,
  onPickSampleExcerpt,
}) => {
  const [activeTab, setActiveTab] = useState<CommentsTab>(
    allowGeneralComments ? 'all' : 'reviews',
  );
  const [commentText, setCommentText] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [manualExcerptOpen, setManualExcerptOpen] = useState(false);

  useEffect(() => {
    if (!allowGeneralComments) {
      setActiveTab('reviews');
    }
  }, [allowGeneralComments]);

  useEffect(() => {
    if (focusedCommentId) {
      const target = comments.find((c) => c.id === focusedCommentId);
      if (target) {
        setActiveTab(target.quoteExcerpt ? 'reviews' : 'all');
      }
      const el = document.getElementById(`comment-item-${focusedCommentId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusedCommentId, comments]);

  const generalComments = comments.filter((c) => !c.quoteExcerpt);
  const excerptReviews = comments.filter((c) => Boolean(c.quoteExcerpt));

  const visibleList = allowGeneralComments
    ? activeTab === 'comments'
      ? generalComments
      : activeTab === 'reviews'
        ? excerptReviews
        : comments
    : excerptReviews;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commentText.trim();
    if (!cleaned) return;
    onAddComment({ text: cleaned });
    setCommentText('');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reviewText.trim();
    if (!cleaned || !pendingExcerpt) return;
    onAddComment({
      text: cleaned,
      quoteExcerpt: pendingExcerpt,
    });
    setReviewText('');
    onClearPendingExcerpt();
    setManualExcerptOpen(false);
  };

  return (
    <section className="space-y-5 pt-6 border-t border-[var(--border-hairline)]">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            {sectionTitle ||
              (allowGeneralComments
                ? 'Коментарі та рецензії'
                : 'Рецензії на уривки розділу')}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {excerptHint ||
              'Виділіть будь-який фрагмент тексту вище, щоб залишити точкову рецензію на уривок'}
          </p>
        </div>

        {allowGeneralComments && (
          <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Усі ({comments.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('comments')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'comments'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Коментарі ({generalComments.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'reviews'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Рецензії ({excerptReviews.length})
            </button>
          </div>
        )}
      </div>

      {/* Pending Excerpt Review Composer */}
      {pendingExcerpt && (
        <form
          onSubmit={handleSubmitReview}
          className="rounded-2xl border border-[var(--accent)]/45 bg-[var(--bg-card)] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <Quote className="h-3.5 w-3.5" />
              <span>Рецензія на обраний уривок</span>
              {pendingChapterTitle && (
                <span className="font-normal text-[var(--text-secondary)]">
                  · {pendingChapterTitle}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClearPendingExcerpt}
              aria-label="Скасувати вибір уривка"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <blockquote className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm italic text-[var(--text-primary)] leading-relaxed">
            «{pendingExcerpt}»
          </blockquote>

          <textarea
            rows={3}
            autoFocus
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Напишіть вашу думку саме про цей фрагмент тексту…"
            className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClearPendingExcerpt}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={!reviewText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Опублікувати рецензію</span>
            </button>
          </div>
        </form>
      )}

      {/* Optional Quick Excerpt Picker (accessible fallback alongside text selection) */}
      {!pendingExcerpt && sampleExcerpts && sampleExcerpts.length > 0 && onPickSampleExcerpt && (
        <div>
          {!manualExcerptOpen ? (
            <button
              type="button"
              onClick={() => setManualExcerptOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Quote className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Обрати фрагмент для рецензії</span>
            </button>
          ) : (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Оберіть абзац або строфу для рецензування
                </span>
                <button
                  type="button"
                  onClick={() => setManualExcerptOpen(false)}
                  className="rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {sampleExcerpts.map((snippet, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onPickSampleExcerpt(snippet);
                      setManualExcerptOpen(false);
                    }}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-2 text-left text-xs leading-relaxed text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors line-clamp-2 cursor-pointer"
                  >
                    «{snippet}»
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* General Comment Composer */}
      {allowGeneralComments && !pendingExcerpt && (
        <form onSubmit={handleSubmitComment} className="space-y-2.5">
          <textarea
            rows={2}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Написати коментар до твору…"
            className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Надіслати</span>
            </button>
          </div>
        </form>
      )}

      {/* Comments / Reviews List */}
      {visibleList.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-5 py-7 text-center text-xs text-[var(--text-secondary)]">
          {allowGeneralComments
            ? 'Поки немає коментарів. Будьте першим читачем, який залишить відгук.'
            : 'У цьому розділі ще немає рецензій на уривки. Виділіть фрагмент тексту, щоб додати першу.'}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleList.map((item) => {
            const isHighlighted = focusedCommentId === item.id;
            return (
              <article
                key={item.id}
                id={`comment-item-${item.id}`}
                className={`rounded-2xl border bg-[var(--bg-card)] p-4 transition-colors ${
                  isHighlighted
                    ? 'border-[var(--accent)] bg-[var(--tag-bg)]/35'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-xs font-semibold text-[var(--tag-text)]">
                      {item.authorInitial}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.authorName}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {item.createdAt}
                      </div>
                    </div>
                  </div>

                  {item.quoteExcerpt && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--tag-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--tag-text)] shrink-0">
                      <Quote className="h-3 w-3" />
                      <span>Рецензія на уривок</span>
                    </span>
                  )}
                </div>

                {item.quoteExcerpt && (
                  <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                    {item.chapterTitle && (
                      <div className="mb-1 text-[11px] font-medium text-[var(--text-secondary)]">
                        {item.chapterTitle}
                      </div>
                    )}
                    <p className="text-xs italic leading-relaxed text-[var(--text-primary)]">
                      «{item.quoteExcerpt}»
                    </p>
                  </div>
                )}

                <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                  {item.text}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
