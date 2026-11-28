import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import { ArticleBlock, WorkComment } from '../types';

interface AnnotatableProseProps {
  body?: string;
  blocks?: ArticleBlock[];
  reviews: WorkComment[];
  isPoem?: boolean;
  fontScale?: 'sm' | 'md' | 'lg';
  serifMode?: boolean;
  onImageBackdrop?: boolean;
  onSelectExcerptForReview: (excerpt: string) => void;
  onClickReviewHighlight?: (commentId: string) => void;
  emptyFallback?: string;
}

interface FloatingButtonPos {
  top: number;
  left: number;
  text: string;
}

function renderHighlightedText(
  text: string,
  reviews: WorkComment[],
  onClickHighlight?: (commentId: string) => void,
  onImageBackdrop = false,
): React.ReactNode {
  const excerpts = reviews
    .filter((r) => r.quoteExcerpt && r.quoteExcerpt.trim().length >= 3)
    .map((r) => ({ id: r.id, quote: r.quoteExcerpt!.trim() }));

  if (excerpts.length === 0 || !text) {
    return text;
  }

  // Find earliest non-overlapping matches in the text
  interface MatchSpan {
    start: number;
    end: number;
    commentId: string;
  }

  const spans: MatchSpan[] = [];
  const lowerText = text.toLowerCase();

  for (const ex of excerpts) {
    const idx = lowerText.indexOf(ex.quote.toLowerCase());
    if (idx !== -1) {
      const end = idx + ex.quote.length;
      const overlaps = spans.some((s) => idx < s.end && end > s.start);
      if (!overlaps) {
        spans.push({ start: idx, end, commentId: ex.id });
      }
    } else {
      // Fallback: match normalizing whitespace/newlines
      const normalizedQuote = ex.quote.replace(/\s+/g, ' ').trim();
      const words = normalizedQuote.split(' ');
      if (words.length >= 2) {
        const escaped = words
          .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('\\s+');
        const regex = new RegExp(escaped, 'i');
        const match = regex.exec(text);
        if (match && match.index !== undefined) {
          const start = match.index;
          const end = start + match[0].length;
          const overlaps = spans.some((s) => start < s.end && end > s.start);
          if (!overlaps) {
            spans.push({ start, end, commentId: ex.id });
          }
        }
      }
    }
  }

  if (spans.length === 0) return text;

  spans.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  spans.forEach((span, idx) => {
    if (span.start > cursor) {
      nodes.push(text.slice(cursor, span.start));
    }
    const fragment = text.slice(span.start, span.end);
    nodes.push(
      <mark
        key={`${span.commentId}-${idx}`}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          onClickHighlight?.(span.commentId);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClickHighlight?.(span.commentId);
          }
        }}
        title="Переглянути рецензію на цей уривок"
        className={
          onImageBackdrop
            ? 'rounded-sm bg-white/22 px-0.5 text-[#FDFDFF] underline decoration-white/85 decoration-2 underline-offset-4 hover:bg-white/30 transition-colors cursor-pointer'
            : 'rounded-sm bg-[var(--tag-bg)] px-0.5 text-[var(--text-primary)] underline decoration-[var(--accent)] decoration-2 underline-offset-4 hover:opacity-85 transition-opacity cursor-pointer'
        }
      >
        {fragment}
      </mark>,
    );
    cursor = span.end;
  });

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes;
}

export const AnnotatableProse: React.FC<AnnotatableProseProps> = ({
  body,
  blocks,
  reviews,
  isPoem = false,
  fontScale = 'md',
  serifMode,
  onImageBackdrop = false,
  onSelectExcerptForReview,
  onClickReviewHighlight,
  emptyFallback,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionBtn, setSelectionBtn] = useState<FloatingButtonPos | null>(null);

  const useSerif = serifMode !== undefined ? serifMode : isPoem;
  const sizeClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-[1.75]'
      : fontScale === 'lg'
        ? 'text-[18px] sm:text-[19px] leading-[1.9]'
        : isPoem || useSerif
          ? 'text-[17px] sm:text-[18px] leading-[1.85]'
          : 'text-[16px] sm:text-[17px] leading-[1.82]';
  const fontClass = useSerif ? 'font-serif-display' : '';

  const evaluateSelection = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionBtn(null);
      return;
    }

    const rawText = sel.toString().replace(/\s+\n/g, '\n').trim();
    if (rawText.length < 3 || rawText.length > 500) {
      setSelectionBtn(null);
      return;
    }

    const range = sel.getRangeAt(0);
    if (
      !container.contains(range.startContainer) ||
      !container.contains(range.endContainer)
    ) {
      setSelectionBtn(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    if (rect.width === 0 && rect.height === 0) {
      setSelectionBtn(null);
      return;
    }

    const relativeTop = rect.top - containerRect.top - 44;
    const clampedTop = relativeTop < 0 ? rect.bottom - containerRect.top + 8 : relativeTop;
    const rawLeft = rect.left - containerRect.left + rect.width / 2;
    const clampedLeft = Math.max(115, Math.min(containerRect.width - 115, rawLeft));

    setSelectionBtn({
      top: clampedTop,
      left: clampedLeft,
      text: rawText,
    });
  }, []);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-excerpt-action="true"]')) return;
      // Selection might change on pointerup; clear stale button immediately on new click
      if (containerRef.current && !containerRef.current.contains(target)) {
        setSelectionBtn(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const handleConfirmSelection = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectionBtn) return;
    const chosen = selectionBtn.text;
    setSelectionBtn(null);
    window.getSelection()?.removeAllRanges();
    onSelectExcerptForReview(chosen);
  };

  return (
    <div
      ref={containerRef}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onMouseUp={() => setTimeout(evaluateSelection, 10)}
      onKeyUp={() => setTimeout(evaluateSelection, 10)}
      onTouchEnd={() => setTimeout(evaluateSelection, 40)}
      className="relative select-text"
    >
      {selectionBtn && (
        <div
          data-excerpt-action="true"
          style={{
            top: `${selectionBtn.top}px`,
            left: `${selectionBtn.left}px`,
          }}
          className="absolute z-30 -translate-x-1/2"
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleConfirmSelection}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-lg hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Quote className="h-3.5 w-3.5" />
            <span>Рецензувати уривок</span>
          </button>
        </div>
      )}

      {blocks && blocks.length > 0 ? (
        <div className="space-y-5">
          {blocks.map((block) => {
            if (block.type === 'paragraph') {
              return (
                <p
                  key={block.id}
                  className={`whitespace-pre-line ${
                    onImageBackdrop
                      ? 'text-[#FDFDFF] drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]'
                      : 'text-[var(--text-primary)]'
                  } ${sizeClass} ${fontClass}`}
                >
                  {renderHighlightedText(
                    block.content,
                    reviews,
                    onClickReviewHighlight,
                    onImageBackdrop,
                  )}
                </p>
              );
            }
            if (block.type === 'heading') {
              return (
                <h3
                  key={block.id}
                  className={`font-serif-display text-2xl sm:text-[26px] font-semibold pt-2 ${
                    onImageBackdrop ? 'text-[#FDFDFF]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {renderHighlightedText(
                    block.content,
                    reviews,
                    onClickReviewHighlight,
                    onImageBackdrop,
                  )}
                </h3>
              );
            }
            if (block.type === 'quote') {
              return (
                <blockquote
                  key={block.id}
                  className={
                    onImageBackdrop
                      ? 'rounded-xl border border-white/25 bg-[#160F0A]/45 px-4 py-3 font-serif-display italic text-lg leading-relaxed text-[#FDFDFF]'
                      : 'rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 font-serif-display italic text-lg leading-relaxed text-[var(--text-primary)]'
                  }
                >
                  «{renderHighlightedText(
                    block.content,
                    reviews,
                    onClickReviewHighlight,
                    onImageBackdrop,
                  )}»
                </blockquote>
              );
            }
            if (block.type === 'image') {
              return (
                <figure key={block.id} className="space-y-2 select-none">
                  <img
                    src={block.content}
                    alt={block.caption || 'Ілюстрація'}
                    referrerPolicy="no-referrer"
                    className="h-56 w-full rounded-xl object-cover border border-[var(--border-hairline)]"
                  />
                  {block.caption && (
                    <figcaption
                      className={`text-center text-xs italic ${
                        onImageBackdrop ? 'text-[#E8E8F2]/80' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {block.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }
            return (
              <div
                key={block.id}
                className={`py-2 text-center tracking-[0.4em] text-sm select-none ${
                  onImageBackdrop ? 'text-[#E8E8F2]/75' : 'text-[var(--text-secondary)]'
                }`}
              >
                ···
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`whitespace-pre-line ${
            onImageBackdrop
              ? 'text-[#FDFDFF] drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]'
              : 'text-[var(--text-primary)]'
          } ${sizeClass} ${fontClass}`}
        >
          {body
            ? renderHighlightedText(
                body,
                reviews,
                onClickReviewHighlight,
                onImageBackdrop,
              )
            : emptyFallback || ''}
        </div>
      )}
    </div>
  );
};
