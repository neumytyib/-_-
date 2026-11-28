import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Heart,
  PauseCircle,
  Pencil,
  Share2,
  Type,
} from 'lucide-react';
import { ArticleBlock, BookChapter, WorkComment, WorkItem } from '../types';
import { getBookRatingSummary, getBookStatusLabel } from '../utils/bookRating';
import { AnnotatableProse } from './AnnotatableProse';
import { CommentsSection } from './CommentsSection';
import { StarRating } from './StarRating';
import { TiltBookCover } from './TiltBookCover';

interface BookDetailViewProps {
  book: WorkItem;
  readChapterIds: string[];
  comments: WorkComment[];
  userRating?: number;
  currentUserId?: string;
  currentUserName?: string;
  onEditCollection?: (collection: WorkItem) => void;
  onRateBook?: (workId: string, rating: number) => void;
  onBack: () => void;
  onToggleLike: (workId: string) => void;
  onToggleBookmark: (workId: string) => void;
  onShareToChat: (work: WorkItem) => void;
  onToggleChapterRead: (bookId: string, chapterId: string, forceRead?: boolean) => void;
  onAddComment: (
    workId: string,
    payload: {
      text: string;
      quoteExcerpt?: string;
      chapterId?: string;
      chapterTitle?: string;
    },
  ) => void;
  notificationSlot?: React.ReactNode;
}

const SPREAD_FLIP_LEAVES = [
  { delayMs: 0, lines: ['88%', '95%', '76%', '92%', '68%', '84%'] },
  { delayMs: 150, lines: ['92%', '80%', '94%', '74%', '88%', '56%'] },
  { delayMs: 300, lines: ['82%', '90%', '84%', '96%', '70%', '62%'] },
  { delayMs: 450, lines: ['94%', '78%', '89%', '82%', '74%', '52%'] },
];

interface ChapterPageData {
  blocks?: ArticleBlock[];
  body?: string;
}

interface ChapterSpread {
  left: ChapterPageData | null;
  right: ChapterPageData | null;
}

function splitSentences(text: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
      let end = i + 1;
      while (
        end < text.length &&
        (text[end] === '»' ||
          text[end] === '"' ||
          text[end] === '”' ||
          text[end] === ')')
      ) {
        end++;
      }
      if (end < text.length && /\s/.test(text[end])) {
        const piece = text.slice(start, end).trim();
        if (piece) parts.push(piece);
        while (end < text.length && /\s/.test(text[end])) end++;
        start = end;
        i = end - 1;
      }
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function splitIntoBalancedTwo(text: string): [string, string] | null {
  const sentences = splitSentences(text);
  if (sentences.length < 2) return null;

  let bestIdx = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < sentences.length; i++) {
    const leftLen = sentences.slice(0, i).join(' ').length + 140;
    const rightLen = sentences.slice(i).join(' ').length;
    const diff = Math.abs(leftLen - rightLen);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [
    sentences.slice(0, bestIdx).join(' '),
    sentences.slice(bestIdx).join(' '),
  ];
}

function splitLongTextChunks(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const sentences = splitSentences(text);
  if (sentences.length <= 1) return [text];

  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > maxChars) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function paginateChapterToSpreads(
  chapter: BookChapter,
  fontScale: 'sm' | 'md' | 'lg',
): ChapterSpread[] {
  const pageCapacity = fontScale === 'sm' ? 1120 : fontScale === 'lg' ? 780 : 940;
  const firstPageReserve = 200;

  if (chapter.blocks && chapter.blocks.length > 0) {
    const expandedBlocks: ArticleBlock[] = [];
    for (const block of chapter.blocks) {
      if (block.type === 'paragraph' && block.content.length > pageCapacity) {
        const chunks = splitLongTextChunks(block.content, pageCapacity - 80);
        chunks.forEach((chunk, idx) => {
          expandedBlocks.push({
            ...block,
            id: `${block.id}-part-${idx}`,
            content: chunk,
          });
        });
      } else {
        expandedBlocks.push(block);
      }
    }

    const blockWeight = (b: ArticleBlock) => {
      if (b.type === 'image') return 420;
      if (b.type === 'divider') return 40;
      if (b.type === 'heading') return b.content.length * 1.5 + 60;
      if (b.type === 'quote') return b.content.length * 1.2 + 80;
      return b.content.length + 70;
    };

    const totalWeight = expandedBlocks.reduce(
      (sum, b) => sum + blockWeight(b),
      0,
    );

    if (
      expandedBlocks.length === 1 &&
      expandedBlocks[0].type === 'paragraph' &&
      totalWeight <= pageCapacity * 1.85
    ) {
      const split = splitIntoBalancedTwo(expandedBlocks[0].content);
      if (split) {
        return [
          {
            left: {
              blocks: [{ ...expandedBlocks[0], id: `${expandedBlocks[0].id}-l`, content: split[0] }],
            },
            right: {
              blocks: [{ ...expandedBlocks[0], id: `${expandedBlocks[0].id}-r`, content: split[1] }],
            },
          },
        ];
      }
    }

    if (expandedBlocks.length >= 2 && totalWeight <= pageCapacity * 1.85) {
      let bestIdx = 1;
      let bestDiff = Infinity;
      for (let i = 1; i < expandedBlocks.length; i++) {
        const leftW =
          expandedBlocks.slice(0, i).reduce((s, b) => s + blockWeight(b), 0) +
          firstPageReserve;
        const rightW = expandedBlocks
          .slice(i)
          .reduce((s, b) => s + blockWeight(b), 0);
        const diff = Math.abs(leftW - rightW);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIdx = i;
        }
      }
      return [
        {
          left: { blocks: expandedBlocks.slice(0, bestIdx) },
          right: { blocks: expandedBlocks.slice(bestIdx) },
        },
      ];
    }

    const pages: ChapterPageData[] = [];
    let currentBlocks: ArticleBlock[] = [];
    let currentWeight = 0;

    for (const block of expandedBlocks) {
      const limit =
        pages.length === 0
          ? Math.max(280, pageCapacity - firstPageReserve)
          : pageCapacity;
      const w = blockWeight(block);
      if (currentBlocks.length > 0 && currentWeight + w > limit) {
        pages.push({ blocks: currentBlocks });
        currentBlocks = [block];
        currentWeight = w;
      } else {
        currentBlocks.push(block);
        currentWeight += w;
      }
    }
    if (currentBlocks.length > 0) {
      pages.push({ blocks: currentBlocks });
    }

    const spreads: ChapterSpread[] = [];
    for (let i = 0; i < pages.length; i += 2) {
      spreads.push({
        left: pages[i] ?? null,
        right: pages[i + 1] ?? null,
      });
    }
    return spreads.length > 0 ? spreads : [{ left: { blocks: [] }, right: null }];
  }

  const rawParagraphs = chapter.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParagraphs.length === 0) {
    return [{ left: { body: '' }, right: null }];
  }

  const paragraphs: string[] = [];
  for (const para of rawParagraphs) {
    if (para.length > pageCapacity) {
      paragraphs.push(...splitLongTextChunks(para, pageCapacity - 80));
    } else {
      paragraphs.push(para);
    }
  }

  const paraWeight = (p: string) => p.length + 75;
  const totalWeight = paragraphs.reduce((sum, p) => sum + paraWeight(p), 0);

  if (paragraphs.length === 1 && totalWeight <= pageCapacity * 1.85) {
    if (!paragraphs[0].includes('\n')) {
      const split = splitIntoBalancedTwo(paragraphs[0]);
      if (split) {
        return [
          {
            left: { body: split[0] },
            right: { body: split[1] },
          },
        ];
      }
    }
    return [{ left: { body: paragraphs[0] }, right: null }];
  }

  if (paragraphs.length >= 2 && totalWeight <= pageCapacity * 1.85) {
    let bestIdx = 1;
    let bestDiff = Infinity;
    for (let i = 1; i < paragraphs.length; i++) {
      const leftW =
        paragraphs.slice(0, i).reduce((s, p) => s + paraWeight(p), 0) +
        firstPageReserve;
      const rightW = paragraphs
        .slice(i)
        .reduce((s, p) => s + paraWeight(p), 0);
      const diff = Math.abs(leftW - rightW);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return [
      {
        left: { body: paragraphs.slice(0, bestIdx).join('\n\n') },
        right: { body: paragraphs.slice(bestIdx).join('\n\n') },
      },
    ];
  }

  const pages: ChapterPageData[] = [];
  let currentParas: string[] = [];
  let currentWeight = 0;

  for (const para of paragraphs) {
    const limit =
      pages.length === 0
        ? Math.max(280, pageCapacity - firstPageReserve)
        : pageCapacity;
    const w = paraWeight(para);
    if (currentParas.length > 0 && currentWeight + w > limit) {
      pages.push({ body: currentParas.join('\n\n') });
      currentParas = [para];
      currentWeight = w;
    } else {
      currentParas.push(para);
      currentWeight += w;
    }
  }
  if (currentParas.length > 0) {
    pages.push({ body: currentParas.join('\n\n') });
  }

  const spreads: ChapterSpread[] = [];
  for (let i = 0; i < pages.length; i += 2) {
    spreads.push({
      left: pages[i] ?? null,
      right: pages[i + 1] ?? null,
    });
  }
  return spreads.length > 0 ? spreads : [{ left: { body: '' }, right: null }];
}

export const BookDetailView: React.FC<BookDetailViewProps> = ({
  book,
  readChapterIds,
  comments,
  userRating = 0,
  currentUserId,
  currentUserName,
  onEditCollection,
  onRateBook,
  onBack,
  onToggleLike,
  onToggleBookmark,
  onShareToChat,
  onToggleChapterRead,
  onAddComment,
  notificationSlot,
}) => {
  const isCollection = Boolean(book.isPoetryCollection);
  const canEditCollection =
    isCollection &&
    Boolean(onEditCollection) &&
    (book.authorId === currentUserId || book.authorName === currentUserName);

  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [activeSpreadIndex, setActiveSpreadIndex] = useState(0);
  const [turningToChapter, setTurningToChapter] = useState<{
    chapter: BookChapter;
    index: number;
  } | null>(null);
  const [chapterFlip, setChapterFlip] = useState<{
    direction: 'next' | 'prev';
    label: string;
  } | null>(null);
  const [pendingExcerpt, setPendingExcerpt] = useState<string | null>(null);
  const [focusedCommentId, setFocusedCommentId] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [serifMode, setSerifMode] = useState(isCollection);

  const commentsRef = useRef<HTMLDivElement>(null);
  const flipTimersRef = useRef<number[]>([]);

  const clearFlipTimers = useCallback(() => {
    flipTimersRef.current.forEach((id) => window.clearTimeout(id));
    flipTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearFlipTimers();
  }, [clearFlipTimers]);

  const chapters: BookChapter[] = useMemo(() => {
    if (book.chapters && book.chapters.length > 0) {
      return book.chapters;
    }
    return [
      {
        id: `${book.id}-ch-1`,
        title: 'Розділ 1 · Текст книги',
        content: book.body,
        wordCount: book.body.trim().split(/\s+/).filter(Boolean).length,
        status: 'published',
      },
    ];
  }, [book]);

  useEffect(() => {
    clearFlipTimers();
    setTurningToChapter(null);
    setChapterFlip(null);
    setActiveChapterId(null);
    setActiveSpreadIndex(0);
    setPendingExcerpt(null);
    setFocusedCommentId(null);
    setSerifMode(Boolean(book.isPoetryCollection));
  }, [book.id, book.isPoetryCollection, clearFlipTimers]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeChapterId, activeSpreadIndex, book.id]);

  const activeChapterIndex = activeChapterId
    ? chapters.findIndex((ch) => ch.id === activeChapterId)
    : -1;
  const activeChapter =
    activeChapterIndex >= 0 ? chapters[activeChapterIndex] : null;

  const chapterSpreads = useMemo(() => {
    if (!activeChapter) return [];
    return paginateChapterToSpreads(activeChapter, fontScale);
  }, [activeChapter, fontScale]);

  const safeSpreadIndex =
    chapterSpreads.length > 0
      ? Math.min(activeSpreadIndex, chapterSpreads.length - 1)
      : 0;

  const openChapterWithFlip = useCallback(
    (chapter: BookChapter, index: number) => {
      clearFlipTimers();
      setPendingExcerpt(null);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        setTurningToChapter(null);
        setActiveSpreadIndex(0);
        setActiveChapterId(chapter.id);
        return;
      }

      setTurningToChapter({ chapter, index });
      const switchTimer = window.setTimeout(() => {
        setActiveSpreadIndex(0);
        setActiveChapterId(chapter.id);
      }, 980);
      const cleanTimer = window.setTimeout(() => {
        setTurningToChapter(null);
      }, 1080);
      flipTimersRef.current = [switchTimer, cleanTimer];
    },
    [clearFlipTimers],
  );

  const flipBetweenChapters = useCallback(
    (targetId: string, direction: 'next' | 'prev') => {
      clearFlipTimers();
      setPendingExcerpt(null);

      const targetChapter = chapters.find((ch) => ch.id === targetId);
      const label = targetChapter?.title || book.title;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        setChapterFlip(null);
        setActiveSpreadIndex(0);
        setActiveChapterId(targetId);
        return;
      }

      setChapterFlip({ direction, label });
      const switchTimer = window.setTimeout(() => {
        setActiveSpreadIndex(0);
        setActiveChapterId(targetId);
      }, 390);
      const cleanTimer = window.setTimeout(() => {
        setChapterFlip(null);
      }, 760);
      flipTimersRef.current = [switchTimer, cleanTimer];
    },
    [book.title, chapters, clearFlipTimers],
  );

  const flipWithinChapter = useCallback(
    (targetSpread: number, direction: 'next' | 'prev') => {
      clearFlipTimers();
      const label = activeChapter?.title || book.title;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        setChapterFlip(null);
        setActiveSpreadIndex(targetSpread);
        return;
      }

      setChapterFlip({ direction, label });
      const switchTimer = window.setTimeout(() => {
        setActiveSpreadIndex(targetSpread);
      }, 370);
      const cleanTimer = window.setTimeout(() => {
        setChapterFlip(null);
      }, 740);
      flipTimersRef.current = [switchTimer, cleanTimer];
    },
    [activeChapter?.title, book.title, clearFlipTimers],
  );

  useEffect(() => {
    if (!activeChapter) return;
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        if (safeSpreadIndex > 0) {
          flipWithinChapter(safeSpreadIndex - 1, 'prev');
        } else if (activeChapterIndex > 0) {
          flipBetweenChapters(chapters[activeChapterIndex - 1].id, 'prev');
        }
      } else if (e.key === 'ArrowRight') {
        if (safeSpreadIndex < chapterSpreads.length - 1) {
          flipWithinChapter(safeSpreadIndex + 1, 'next');
        } else if (activeChapterIndex < chapters.length - 1) {
          flipBetweenChapters(chapters[activeChapterIndex + 1].id, 'next');
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    activeChapter,
    activeChapterIndex,
    chapterSpreads.length,
    chapters,
    flipBetweenChapters,
    flipWithinChapter,
    safeSpreadIndex,
  ]);

  const readCount = chapters.filter((ch) => readChapterIds.includes(ch.id)).length;
  const progressPercent =
    chapters.length > 0 ? Math.round((readCount / chapters.length) * 100) : 0;
  const totalWords = chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0);

  const nextUnreadIndex = chapters.findIndex((ch) => !readChapterIds.includes(ch.id));
  const resolvedNextIndex = nextUnreadIndex >= 0 ? nextUnreadIndex : 0;
  const nextUnreadChapter = chapters[resolvedNextIndex];

  const spineBg = book.bookSpineColor || '#3D3B46';
  const accentText = book.bookAccentColor || '#E3E4F5';

  const handleSelectExcerpt = (excerpt: string) => {
    setPendingExcerpt(excerpt);
    setTimeout(() => {
      commentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleHighlightClick = (commentId: string) => {
    setFocusedCommentId(commentId);
    commentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // ==================== CHAPTER READER MODE (TWO-PAGE SPREAD) ====================
  if (activeChapter) {
    const isChapterRead = readChapterIds.includes(activeChapter.id);
    const prevChapter =
      activeChapterIndex > 0 ? chapters[activeChapterIndex - 1] : null;
    const nextChapter =
      activeChapterIndex < chapters.length - 1
        ? chapters[activeChapterIndex + 1]
        : null;

    const currentSpread = chapterSpreads[safeSpreadIndex] || {
      left: { body: activeChapter.content },
      right: null,
    };
    const isFirstSpread = safeSpreadIndex === 0;
    const isLastSpread = safeSpreadIndex >= chapterSpreads.length - 1;
    const leftPageNum = safeSpreadIndex * 2 + 1;
    const rightPageNum = safeSpreadIndex * 2 + 2;
    const readMins = Math.max(1, Math.round(activeChapter.wordCount / 160));

    const chapterReviews = comments.filter(
      (c) =>
        Boolean(c.quoteExcerpt) &&
        (!c.chapterId || c.chapterId === activeChapter.id),
    );

    const chapterSampleExcerpts = (
      activeChapter.blocks && activeChapter.blocks.length > 0
        ? activeChapter.blocks
            .filter(
              (b) =>
                b.type === 'paragraph' ||
                b.type === 'quote' ||
                b.type === 'heading',
            )
            .map((b) => b.content.trim())
        : activeChapter.content.split(/\n\s*\n/).map((p) => p.trim())
    ).filter((t) => t.length >= 10);

    return (
      <div className="flex-1 min-w-0 pb-24 lg:pb-14">
        <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  clearFlipTimers();
                  setChapterFlip(null);
                  setPendingExcerpt(null);
                  setActiveSpreadIndex(0);
                  setActiveChapterId(null);
                }}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                <span>{isCollection ? 'До змісту збірки' : 'До змісту книги'}</span>
              </button>

              <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-secondary)] min-w-0">
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {book.title}
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap shrink-0 tabular-nums">
                  {isCollection ? 'Вірш' : 'Розділ'} {activeChapterIndex + 1} з {chapters.length}
                </span>
                {chapterSpreads.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap shrink-0 tabular-nums">
                      Розворот {safeSpreadIndex + 1}/{chapterSpreads.length}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Interactive Reader Typography Controls */}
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

              <button
                type="button"
                onClick={() => onToggleChapterRead(book.id, activeChapter.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isChapterRead
                    ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                {isChapterRead ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Прочитано</span>
                  </>
                ) : (
                  <>
                    <Circle className="h-3.5 w-3.5" />
                    <span>Позначити прочитаним</span>
                  </>
                )}
              </button>
              {notificationSlot}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 space-y-10">
          {/* Open 2-Page Chapter Spread */}
          <div className="relative" style={{ perspective: '1800px' }}>
            <section
              aria-label={`Читання: ${activeChapter.title}`}
              className="animate-book-page-enter relative grid grid-cols-1 lg:grid-cols-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-xl dark:shadow-[0_22px_56px_rgba(0,0,0,0.62)] overflow-hidden lg:min-h-[700px] xl:min-h-[760px]"
            >
              {/* Outer page-edge subtle shading */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/[0.04] to-transparent dark:from-black/30"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/[0.04] to-transparent dark:from-black/30"
              />

              {/* Center Book Spine Fold */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:flex absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 z-10 items-stretch justify-center"
              >
                <div className="w-6 bg-gradient-to-r from-transparent via-black/[0.04] to-black/[0.09] dark:via-black/20 dark:to-black/45" />
                <div className="w-px bg-[var(--border-hairline)]" />
                <div className="w-6 bg-gradient-to-l from-transparent via-black/[0.03] to-black/[0.07] dark:via-black/15 dark:to-black/38" />
              </div>

              {/* LEFT PAGE */}
              <div className="relative p-6 sm:p-9 lg:p-12 xl:p-14 lg:pr-14 flex flex-col justify-between gap-8 border-b lg:border-b-0 border-[var(--border-hairline)]">
                <div className="space-y-6">
                  {/* Running Header */}
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]/65 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                    <span className="truncate">{book.title}</span>
                    <span className="whitespace-nowrap shrink-0">
                      {isCollection ? 'Вірш' : 'Розділ'} {activeChapterIndex + 1} з {chapters.length} · ≈ {readMins} хв
                    </span>
                  </div>

                  {isFirstSpread && (
                    <header className="space-y-2 pb-4 border-b border-[var(--border-hairline)]">
                      <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-semibold leading-tight text-[var(--text-primary)] text-balance">
                        {activeChapter.title}
                      </h1>
                    </header>
                  )}

                  {currentSpread.left && (
                    <AnnotatableProse
                      blocks={currentSpread.left.blocks}
                      body={currentSpread.left.body}
                      isPoem={isCollection}
                      reviews={chapterReviews}
                      fontScale={fontScale}
                      serifMode={serifMode}
                      onSelectExcerptForReview={handleSelectExcerpt}
                      onClickReviewHighlight={handleHighlightClick}
                      emptyFallback="Текст цього розділу ще наповнюється."
                    />
                  )}
                </div>

                {/* Left Page Footer: Page Folio & Back/Prev Action */}
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]/65">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {leftPageNum}
                  </span>

                  {!isFirstSpread ? (
                    <button
                      type="button"
                      disabled={Boolean(chapterFlip)}
                      onClick={() => flipWithinChapter(safeSpreadIndex - 1, 'prev')}
                      className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                      <span>Попередня сторінка</span>
                    </button>
                  ) : prevChapter ? (
                    <button
                      type="button"
                      disabled={Boolean(chapterFlip)}
                      onClick={() => flipBetweenChapters(prevChapter.id, 'prev')}
                      className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                      <span>{isCollection ? 'Попередній вірш' : 'Попередній розділ'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        clearFlipTimers();
                        setChapterFlip(null);
                        setPendingExcerpt(null);
                        setActiveSpreadIndex(0);
                        setActiveChapterId(null);
                      }}
                      className="group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                      <span>До змісту</span>
                    </button>
                  )}
                </div>
              </div>

              {/* RIGHT PAGE */}
              <div className="relative p-6 sm:p-9 lg:p-12 xl:p-14 lg:pl-14 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  {/* Running Header */}
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]/65 text-xs font-medium text-[var(--text-secondary)]">
                    <span className="truncate">{activeChapter.title}</span>
                    <span className="whitespace-nowrap shrink-0">
                      {book.authorName}
                    </span>
                  </div>

                  {currentSpread.right ? (
                    <AnnotatableProse
                      blocks={currentSpread.right.blocks}
                      body={currentSpread.right.body}
                      isPoem={isCollection}
                      reviews={chapterReviews}
                      fontScale={fontScale}
                      serifMode={serifMode}
                      onSelectExcerptForReview={handleSelectExcerpt}
                      onClickReviewHighlight={handleHighlightClick}
                    />
                  ) : (
                    <div className="py-10 flex flex-col justify-center space-y-4">
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {isCollection ? 'Про поезію' : 'Кінець розділу'}
                      </span>
                      <h2 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)] text-balance">
                        {activeChapter.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-md">
                        {isCollection
                          ? 'Виділіть будь-який рядок на сусідній сторінці, щоб додати власний відгук, або перейдіть до наступного вірша зі збірки.'
                          : 'Виділіть будь-який уривок тексту на сусідній сторінці, щоб додати власну рецензію, або перейдіть до наступного розділу.'}
                      </p>
                      <div className="pt-2 flex items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                        <span>{activeChapter.wordCount} слів</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Прочитано {readCount} з {chapters.length} {isCollection ? 'віршів' : 'розділів'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Page Footer: Next Action & Page Folio */}
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]/65">
                  {!isLastSpread ? (
                    <button
                      type="button"
                      disabled={Boolean(chapterFlip)}
                      onClick={() => flipWithinChapter(safeSpreadIndex + 1, 'next')}
                      className="group inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Наступна сторінка</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </button>
                  ) : nextChapter ? (
                    <button
                      type="button"
                      disabled={Boolean(chapterFlip)}
                      onClick={() => {
                        onToggleChapterRead(book.id, activeChapter.id, true);
                        flipBetweenChapters(nextChapter.id, 'next');
                      }}
                      className="group inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Позначити прочитаним і далі</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleChapterRead(book.id, activeChapter.id, true);
                        clearFlipTimers();
                        setChapterFlip(null);
                        setPendingExcerpt(null);
                        setActiveSpreadIndex(0);
                        setActiveChapterId(null);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isCollection ? 'Завершити збірку' : 'Завершити книгу'}</span>
                    </button>
                  )}

                  <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {rightPageNum}
                  </span>
                </div>
              </div>
            </section>

            {/* 3D Page-Flip Overlay Hinged on the Center Spine */}
            {chapterFlip && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 lg:left-1/2 lg:right-0 z-30"
                style={{ perspective: '1800px' }}
              >
                <div
                  className={`absolute inset-0 rounded-2xl lg:rounded-l-none border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_18px_44px_rgba(0,0,0,0.72)] ${
                    chapterFlip.direction === 'next'
                      ? 'animate-spread-leaf-next'
                      : 'animate-spread-leaf-prev'
                  }`}
                >
                  {/* Front side of turning leaf */}
                  <div
                    className="absolute inset-0 p-8 lg:p-11 flex flex-col justify-between bg-[var(--bg-card)]"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/[0.07] to-transparent dark:from-black/40" />
                    <div className="text-[11px] font-medium text-[var(--text-secondary)] opacity-75 truncate">
                      {chapterFlip.label}
                    </div>
                    <div className="space-y-3.5 opacity-55 my-auto">
                      <div className="h-2.5 w-4/5 rounded-full bg-[var(--border-hairline)]" />
                      <div className="h-2.5 w-11/12 rounded-full bg-[var(--border-hairline)]" />
                      <div className="h-2.5 w-3/4 rounded-full bg-[var(--border-hairline)]" />
                      <div className="h-2.5 w-10/12 rounded-full bg-[var(--border-hairline)]" />
                      <div className="h-2.5 w-2/3 rounded-full bg-[var(--border-hairline)]" />
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] opacity-60">
                      {book.title}
                    </div>
                  </div>

                  {/* Back side of turning leaf */}
                  <div
                    className="absolute inset-0 bg-[var(--bg-subtle)]"
                    style={{
                      transform: 'rotateY(180deg)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <div className="h-full w-full bg-gradient-to-l from-black/10 via-transparent to-transparent dark:from-black/35" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chapter Excerpt Reviews ONLY (no regular comments on book chapters) */}
          <div ref={commentsRef}>
            <CommentsSection
              comments={chapterReviews}
              allowGeneralComments={false}
              pendingExcerpt={pendingExcerpt}
              pendingChapterTitle={activeChapter.title}
              onClearPendingExcerpt={() => setPendingExcerpt(null)}
              onAddComment={(payload) =>
                onAddComment(book.id, {
                  ...payload,
                  chapterId: activeChapter.id,
                  chapterTitle: activeChapter.title,
                })
              }
              focusedCommentId={focusedCommentId}
              sectionTitle="Рецензії на уривки розділу"
              excerptHint="У розділах книги доступні рецензії на конкретні уривки. Загальні коментарі до книги можна залишити на її головній сторінці."
              sampleExcerpts={chapterSampleExcerpts}
              onPickSampleExcerpt={handleSelectExcerpt}
            />
          </div>
        </div>
      </div>
    );
  }

  // ==================== OPEN BOOK TWO-PAGE SPREAD ====================
  const bookSampleExcerpts = book.excerpt
    ? [book.excerpt, ...book.body.split(/\n\s*\n/).slice(0, 2)].filter(
        (s) => s.trim().length >= 10,
      )
    : [];

  return (
    <div className="flex-1 min-w-0 pb-24 lg:pb-14">
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                clearFlipTimers();
                setTurningToChapter(null);
                onBack();
              }}
              className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Назад</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-secondary)] truncate">
              <span>{isCollection ? 'Збірка віршів' : 'Книга'}</span>
              <span aria-hidden="true">·</span>
              <span>{book.genre || 'Видання'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canEditCollection && (
              <button
                type="button"
                onClick={() => onEditCollection?.(book)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Редагувати збірку</span>
              </button>
            )}
            {notificationSlot}
          </div>
        </div>
      </header>

      <div className="animate-book-page-enter mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 space-y-10">
        {/* Open 2-Page Book Spread */}
        <section
          aria-label={isCollection ? 'Розворот збірки віршів' : 'Розворот книги'}
          className="relative grid grid-cols-1 lg:grid-cols-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-xl dark:shadow-[0_22px_56px_rgba(0,0,0,0.62)] overflow-hidden lg:min-h-[680px] xl:min-h-[750px]"
          style={{ perspective: '1800px' }}
        >
          {/* Outer page-edge subtle shading */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/[0.04] to-transparent dark:from-black/30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/[0.04] to-transparent dark:from-black/30"
          />

          {/* Center Book Spine Fold */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:flex absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 z-10 items-stretch justify-center"
          >
            <div className="w-6 bg-gradient-to-r from-transparent via-black/[0.04] to-black/[0.09] dark:via-black/20 dark:to-black/45" />
            <div className="w-px bg-[var(--border-hairline)]" />
            <div className="w-6 bg-gradient-to-l from-transparent via-black/[0.03] to-black/[0.07] dark:via-black/15 dark:to-black/38" />
          </div>

          {/* LEFT PAGE: Book Info, Description, Progress, Actions */}
          <div className="relative p-6 sm:p-9 lg:p-12 xl:p-14 lg:pr-14 flex flex-col justify-between gap-8 border-b lg:border-b-0 border-[var(--border-hairline)]">
            <div className="space-y-7">
              {/* Top: Cover + Key Metadata */}
              <div className="flex flex-col sm:flex-row gap-7 items-start">
                <div className="w-44 sm:w-48 lg:w-52 shrink-0 mx-auto sm:mx-0">
                  <TiltBookCover
                    title={book.title}
                    authorName={book.authorName}
                    genre={isCollection ? 'Збірка віршів' : book.genre}
                    coverImage={book.coverImage}
                    spineColor={spineBg}
                    accentColor={accentText}
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--tag-text)]">
                      {isCollection ? 'Збірка віршів' : book.genre || 'Книга'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                      {book.bookStatus === 'completed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : book.bookStatus === 'abandoned' ? (
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                      )}
                      <span>{getBookStatusLabel(book.bookStatus)}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {chapters.length} {isCollection ? 'вірш.' : 'розд.'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{totalWords} сл.</span>
                  </div>

                  <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-semibold leading-tight text-[var(--text-primary)] text-balance">
                    {book.title}
                  </h1>

                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--tag-bg)] text-xs font-semibold text-[var(--tag-text)]">
                      {book.authorInitial}
                    </span>
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {book.authorName}
                    </span>
                  </div>

                  {(() => {
                    const rating = getBookRatingSummary(book, userRating);
                    return (
                      <div className="pt-2">
                        <StarRating
                          compact
                          average={rating.average}
                          count={rating.count}
                          userRating={rating.userRating}
                          onRate={(stars) => onRateBook?.(book.id, stars)}
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Description (Annotatable) */}
              <div className="pt-5 border-t border-[var(--border-hairline)] text-[15px] sm:text-base leading-relaxed text-[var(--text-primary)]">
                <AnnotatableProse
                  body={book.excerpt}
                  reviews={comments.filter((c) => Boolean(c.quoteExcerpt))}
                  onSelectExcerptForReview={handleSelectExcerpt}
                  onClickReviewHighlight={handleHighlightClick}
                />
              </div>

              {book.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--tag-text)]">
                  {book.tags.map((tag, idx) => (
                    <React.Fragment key={tag}>
                      <span className="font-medium">{tag}</span>
                      {idx < book.tags.length - 1 && (
                        <span aria-hidden="true" className="text-[var(--text-secondary)]">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* Reading Progress */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Прогрес читання
                  </span>
                  <span className="text-[var(--text-secondary)] tabular-nums">
                    Прочитано {readCount} з {chapters.length} {isCollection ? 'віршів' : 'розділів'} · {progressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] via-[#D97724] to-[#E8AF52] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Left Page: Actions + Page Folio */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(turningToChapter)}
                  onClick={() =>
                    openChapterWithFlip(nextUnreadChapter, resolvedNextIndex)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-75 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {readCount > 0 && readCount < chapters.length
                      ? `Продовжити: ${nextUnreadChapter.title.split('·')[0].trim()}`
                      : readCount === chapters.length
                        ? isCollection
                          ? 'Перечитати з 1 вірша'
                          : 'Перечитати з 1 розділу'
                        : 'Почати читання'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleLike(book.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    book.isLiked
                      ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${book.isLiked ? 'fill-current animate-icon-pop' : ''}`}
                  />
                  <span className="tabular-nums">{book.likes}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(book.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    book.isBookmarked
                      ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${book.isBookmarked ? 'fill-current animate-icon-pop' : ''}`}
                  />
                  <span>{book.isBookmarked ? 'Збережено' : 'Зберегти'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onShareToChat(book)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Поділитися</span>
                </button>
              </div>

              <div className="hidden lg:flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums pt-2 border-t border-[var(--border-hairline)]/60">
                <span>1</span>
                <span>{isCollection ? 'Про збірку' : 'Про видання'}</span>
              </div>
            </div>
          </div>

          {/* RIGHT PAGE: Table of Contents (Зміст з розділами / віршами) */}
          <div className="relative p-6 sm:p-9 lg:p-12 xl:p-14 lg:pl-14 flex flex-col justify-between gap-7">
            <div className="space-y-5">
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div>
                  <h2 className="font-serif-display text-2xl lg:text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
                    {isCollection ? 'Зміст збірки' : 'Зміст книги'}
                  </h2>
                  <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)]">
                    {isCollection
                      ? 'Натисніть на вірш, щоб перегорнути до нього сторінку'
                      : 'Натисніть на розділ, щоб перегорнути до нього сторінку'}
                  </p>
                </div>
                <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums shrink-0">
                  {readCount} / {chapters.length}
                </span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {chapters.map((chapter, index) => {
                  const isRead = readChapterIds.includes(chapter.id);
                  const readMins = Math.max(
                    1,
                    Math.round((chapter.wordCount || 80) / 160),
                  );

                  return (
                    <div
                      key={chapter.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-2.5 -mx-2.5 rounded-xl hover:bg-[var(--bg-subtle)]/45 transition-colors"
                    >
                      <button
                        type="button"
                        disabled={Boolean(turningToChapter)}
                        onClick={() => openChapterWithFlip(chapter, index)}
                        className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group"
                      >
                        <span className="mt-0.5 sm:mt-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-secondary)] tabular-nums group-hover:bg-[var(--tag-bg)] group-hover:text-[var(--tag-text)] transition-colors">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                            {chapter.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                            <span>{chapter.wordCount} слів</span>
                            <span aria-hidden="true">·</span>
                            <span>≈ {readMins} хв</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-11 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => onToggleChapterRead(book.id, chapter.id)}
                          title={
                            isRead
                              ? 'Позначити як непрочитаний'
                              : 'Позначити як прочитаний'
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            isRead
                              ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isRead ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Прочитано</span>
                            </>
                          ) : (
                            <>
                              <Circle className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Не прочитано</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(turningToChapter)}
                          onClick={() => openChapterWithFlip(chapter, index)}
                          className="group inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>Читати</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums pt-2 border-t border-[var(--border-hairline)]/60">
              <span>Зміст</span>
              <span>2</span>
            </div>
          </div>

          {/* 3D Page-Turning Overlay Across Center Spine When Opening a Chapter */}
          {turningToChapter && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 lg:left-1/2 lg:right-0 z-30"
              style={{ perspective: '1800px' }}
            >
              {/* Revealed Target Chapter Page Underneath */}
              <div className="animate-spread-target absolute inset-0 bg-[var(--bg-card)] p-6 sm:p-10 lg:pl-12 flex flex-col justify-between overflow-hidden">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/[0.08] to-transparent dark:from-black/45" />

                <div className="space-y-4">
                  <div className="text-xs font-semibold text-[var(--accent)] tabular-nums">
                    Розділ {turningToChapter.index + 1} з {chapters.length}
                  </div>
                  <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold leading-tight text-[var(--text-primary)]">
                    {turningToChapter.chapter.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-6 pt-2">
                    {turningToChapter.chapter.content}
                  </p>
                </div>

                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums pt-4 border-t border-[var(--border-hairline)]/60">
                  {turningToChapter.chapter.wordCount} слів
                </div>
              </div>

              {/* Flipping Paper Leaves Hinged at the Book Center Spine */}
              {SPREAD_FLIP_LEAVES.map((leaf, leafIdx) => (
                <div
                  key={leafIdx}
                  className="animate-spread-leaf-next absolute inset-0 border-l border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_18px_44px_rgba(0,0,0,0.72)] overflow-hidden"
                  style={{
                    animationDelay: `${leaf.delayMs}ms`,
                    zIndex: 20 - leafIdx,
                  }}
                >
                  {/* Front side of flipping page */}
                  <div
                    className="absolute inset-0 p-8 lg:p-12 flex flex-col justify-between bg-[var(--bg-card)]"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/[0.07] to-transparent dark:from-black/40" />
                    <div className="text-xs font-medium text-[var(--text-secondary)] opacity-75 tabular-nums">
                      Сторінка {leafIdx + 3}
                    </div>
                    <div className="space-y-3.5 opacity-60 my-auto">
                      {leaf.lines.map((w, i) => (
                        <div
                          key={i}
                          className="h-2 rounded-full bg-[var(--border-hairline)]"
                          style={{ width: w }}
                        />
                      ))}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] opacity-60 tabular-nums">
                      {book.title}
                    </div>
                  </div>

                  {/* Back side of flipping page */}
                  <div
                    className="absolute inset-0 bg-[var(--bg-subtle)]"
                    style={{
                      transform: 'rotateY(180deg)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <div className="h-full w-full bg-gradient-to-l from-black/10 via-transparent to-transparent dark:from-black/35" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Book Comments & Excerpt Reviews */}
        <div ref={commentsRef}>
          <CommentsSection
            comments={comments}
            allowGeneralComments={true}
            pendingExcerpt={pendingExcerpt}
            onClearPendingExcerpt={() => setPendingExcerpt(null)}
            onAddComment={(payload) => onAddComment(book.id, payload)}
            focusedCommentId={focusedCommentId}
            sectionTitle="Коментарі та рецензії до книги"
            excerptHint="Коментуйте книгу загалом або виділіть уривок в описі чи в будь-якому розділі, щоб залишити точкову рецензію"
            sampleExcerpts={bookSampleExcerpts}
            onPickSampleExcerpt={handleSelectExcerpt}
          />
        </div>
      </div>
    </div>
  );
};
