import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUpRight,
  BookOpen,
  Heart,
  MessageSquare,
  Search,
} from 'lucide-react';
import {
  Author,
  BookOriginRect,
  UserProfile,
  WorkComment,
  WorkItem,
  WorkKind,
} from '../types';

interface ProfileStatsPanelProps {
  user: UserProfile;
  works: WorkItem[];
  authors: Author[];
  commentsByWork: Record<string, WorkComment[]>;
  readChaptersByBook: Record<string, string[]>;
  onSelectWork: (work: WorkItem, originRect?: BookOriginRect) => void;
  onEditDraft: (draft: WorkItem) => void;
}

type PeriodFilter = '7d' | '30d' | 'all';
type KindFilter = 'all' | WorkKind;
type ChartMetric = 'reads' | 'likes' | 'comments';
type SortKey = 'likes' | 'comments' | 'words' | 'reads' | 'title';

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function getWorkWordCount(work: WorkItem): number {
  if (work.kind === 'book' && work.chapters && work.chapters.length > 0) {
    return work.chapters.reduce(
      (sum, ch) => sum + (ch.wordCount || countWords(ch.content)),
      0,
    );
  }
  if (work.articleBlocks && work.articleBlocks.length > 0) {
    return work.articleBlocks.reduce(
      (sum, block) =>
        block.type === 'divider' || block.type === 'image'
          ? sum
          : sum + countWords(block.content),
      0,
    );
  }
  return countWords(work.body);
}

function estimateWorkReads(work: WorkItem, commentCount: number): number {
  const kindMultiplier = work.kind === 'book' ? 6.4 : work.kind === 'poem' ? 5.1 : 5.8;
  return Math.max(
    work.isDraft ? 0 : 24,
    Math.round(work.likes * kindMultiplier + commentCount * 18),
  );
}

function formatKindLabel(kind: WorkKind): string {
  if (kind === 'poem') return 'Вірш';
  if (kind === 'article') return 'Стаття';
  return 'Книга';
}

export const ProfileStatsPanel: React.FC<ProfileStatsPanelProps> = ({
  user,
  works,
  authors,
  commentsByWork,
  readChaptersByBook,
  onSelectWork,
  onEditDraft,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('reads');
  const [tableQuery, setTableQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('likes');
  const [sortAsc, setSortAsc] = useState(false);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const myAllWorks = useMemo(
    () =>
      works.filter((w) => w.authorId === user.id || w.authorName === user.name),
    [works, user.id, user.name],
  );

  const myPublishedWorks = useMemo(
    () => myAllWorks.filter((w) => !w.isDraft),
    [myAllWorks],
  );

  const myDrafts = useMemo(
    () => myAllWorks.filter((w) => w.isDraft),
    [myAllWorks],
  );

  const periodFactor = period === '7d' ? 0.28 : period === '30d' ? 0.68 : 1;

  const filteredPublished = useMemo(() => {
    if (kindFilter === 'all') return myPublishedWorks;
    return myPublishedWorks.filter((w) => w.kind === kindFilter);
  }, [myPublishedWorks, kindFilter]);

  const workMetrics = useMemo(() => {
    return filteredPublished.map((work) => {
      const workComments = commentsByWork[work.id] || [];
      const excerptReviewsCount = workComments.filter((c) =>
        Boolean(c.quoteExcerpt),
      ).length;
      const words = getWorkWordCount(work);
      const baseReads = estimateWorkReads(work, workComments.length);
      const reads = Math.max(1, Math.round(baseReads * periodFactor));
      const scaledLikes =
        period === 'all'
          ? work.likes
          : Math.max(0, Math.round(work.likes * periodFactor));
      const scaledComments =
        period === 'all'
          ? workComments.length
          : Math.max(0, Math.round(workComments.length * (period === '7d' ? 0.5 : 0.85)));

      return {
        work,
        words,
        reads,
        likes: scaledLikes,
        totalLikes: work.likes,
        commentsCount: scaledComments,
        totalCommentsCount: workComments.length,
        excerptReviewsCount,
        readMinutes: Math.max(1, Math.round(words / 160)),
      };
    });
  }, [filteredPublished, commentsByWork, period, periodFactor]);

  const summary = useMemo(() => {
    const totalLikes = workMetrics.reduce((s, m) => s + m.likes, 0);
    const totalReads = workMetrics.reduce((s, m) => s + m.reads, 0);
    const totalComments = workMetrics.reduce((s, m) => s + m.commentsCount, 0);
    const totalReviews = workMetrics.reduce(
      (s, m) => s + m.excerptReviewsCount,
      0,
    );
    const totalWords = workMetrics.reduce((s, m) => s + m.words, 0);
    const avgLikes =
      workMetrics.length > 0 ? Math.round(totalLikes / workMetrics.length) : 0;
    const avgReadMinutes =
      workMetrics.length > 0
        ? (
            workMetrics.reduce((s, m) => s + m.readMinutes, 0) /
            workMetrics.length
          ).toFixed(1)
        : '0';

    return {
      totalLikes,
      totalReads,
      totalComments,
      totalReviews,
      totalWords,
      avgLikes,
      avgReadMinutes,
    };
  }, [workMetrics]);

  // Format breakdown across all published works of the author
  const formatBreakdown = useMemo(() => {
    const kinds: Array<{ kind: WorkKind; label: string }> = [
      { kind: 'poem', label: 'Вірші' },
      { kind: 'article', label: 'Статті' },
      { kind: 'book', label: 'Книги' },
    ];
    const total = Math.max(1, myPublishedWorks.length);

    return kinds.map(({ kind, label }) => {
      const items = myPublishedWorks.filter((w) => w.kind === kind);
      const likes = items.reduce((s, w) => s + w.likes, 0);
      const words = items.reduce((s, w) => s + getWorkWordCount(w), 0);
      const share = Math.round((items.length / total) * 100);
      return {
        kind,
        label,
        count: items.length,
        likes,
        words,
        share,
      };
    });
  }, [myPublishedWorks]);

  // Reader activity computed from real app state
  const readerActivity = useMemo(() => {
    const bookmarkedWorks = works.filter((w) => w.isBookmarked).length;
    const booksWithProgress = Object.keys(readChaptersByBook).filter(
      (id) => (readChaptersByBook[id] || []).length > 0,
    ).length;
    const totalReadChapters = Object.values(readChaptersByBook).reduce(
      (sum, arr) => sum + arr.length,
      0,
    );
    const totalLikedByUser = works.filter((w) => w.isLiked).length;
    const authoredComments = Object.values(commentsByWork)
      .flat()
      .filter((c) => c.authorId === user.id || c.authorName === user.name).length;
    const followedAuthors = authors.filter((a) => a.isFollowed).length;

    return {
      bookmarkedWorks,
      booksWithProgress,
      totalReadChapters,
      totalLikedByUser,
      authoredComments,
      followedAuthors,
    };
  }, [works, readChaptersByBook, commentsByWork, authors, user.id, user.name]);

  // Tag performance across author's works
  const tagStats = useMemo(() => {
    const map = new Map<string, { tag: string; worksCount: number; likes: number }>();
    filteredPublished.forEach((work) => {
      work.tags.forEach((tag) => {
        const current = map.get(tag) || { tag, worksCount: 0, likes: 0 };
        current.worksCount += 1;
        current.likes += work.likes;
        map.set(tag, current);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 6);
  }, [filteredPublished]);

  // Chart series anchored to author's real totals
  const chartSeries = useMemo(() => {
    const labels =
      period === '7d'
        ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']
        : period === '30d'
          ? ['Тиж 1', 'Тиж 2', 'Тиж 3', 'Тиж 4', 'Тиж 5', 'Ост. дні']
          : ['Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис'];

    const weights =
      period === '7d'
        ? [0.11, 0.14, 0.18, 0.13, 0.19, 0.15, 0.1]
        : [0.12, 0.15, 0.14, 0.18, 0.2, 0.21];

    const totalBase =
      chartMetric === 'reads'
        ? summary.totalReads
        : chartMetric === 'likes'
          ? summary.totalLikes
          : Math.max(summary.totalComments, filteredPublished.length);

    return labels.map((label, idx) => {
      const value =
        totalBase === 0
          ? 0
          : Math.max(1, Math.round(totalBase * weights[idx]));
      return { label, value };
    });
  }, [period, chartMetric, summary, filteredPublished.length]);

  const maxChartValue = Math.max(1, ...chartSeries.map((d) => d.value));

  // Sorted & filtered table rows (includes drafts when query matches or kind matches)
  const tableRows = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    const draftRows = myDrafts
      .filter((d) => kindFilter === 'all' || d.kind === kindFilter)
      .map((work) => {
        const words = getWorkWordCount(work);
        return {
          work,
          words,
          reads: 0,
          likes: 0,
          totalLikes: 0,
          commentsCount: 0,
          totalCommentsCount: 0,
          excerptReviewsCount: 0,
          readMinutes: Math.max(1, Math.round(words / 160)),
        };
      });

    const combined = [...workMetrics, ...draftRows].filter((row) =>
      q
        ? row.work.title.toLowerCase().includes(q) ||
          row.work.tags.some((t) => t.toLowerCase().includes(q))
        : true,
    );

    combined.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'title') {
        cmp = a.work.title.localeCompare(b.work.title, 'uk');
      } else if (sortKey === 'words') {
        cmp = a.words - b.words;
      } else if (sortKey === 'reads') {
        cmp = a.reads - b.reads;
      } else if (sortKey === 'comments') {
        cmp = a.totalCommentsCount - b.totalCommentsCount;
      } else {
        cmp = a.likes - b.likes;
      }
      return sortAsc ? cmp : -cmp;
    });

    return combined;
  }, [workMetrics, myDrafts, kindFilter, tableQuery, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const activeBar =
    hoveredBarIdx !== null ? chartSeries[hoveredBarIdx] : chartSeries[chartSeries.length - 1];

  const metricUnitLabel =
    chartMetric === 'reads'
      ? 'прочитань'
      : chartMetric === 'likes'
        ? 'вподобань'
        : 'коментарів';

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Період статистики"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1"
          >
            {(
              [
                { id: '7d', label: '7 днів' },
                { id: '30d', label: '30 днів' },
                { id: 'all', label: 'Увесь час' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  period === opt.id
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Тип творів"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 overflow-x-auto no-scrollbar max-w-full"
          >
            {(
              [
                { id: 'all', label: 'Усі формати' },
                { id: 'poem', label: 'Вірші' },
                { id: 'article', label: 'Статті' },
                { id: 'book', label: 'Книги' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKindFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kindFilter === opt.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          Опубліковано: {filteredPublished.length} · Чернеток: {myDrafts.length}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent)]/50 hover:shadow-sm dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.48)]">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Прочитання творів
          </div>
          <div className="mt-2 font-serif-display text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
            {summary.totalReads.toLocaleString('uk-UA')}
          </div>
          <div className="mt-2 pt-2.5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] tabular-nums">
            Середній час читання · ≈ {summary.avgReadMinutes} хв
          </div>
        </div>

        <div className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent)]/50 hover:shadow-sm dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.48)]">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Отримані вподобання
          </div>
          <div className="mt-2 font-serif-display text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
            {summary.totalLikes.toLocaleString('uk-UA')}
          </div>
          <div className="mt-2 pt-2.5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] tabular-nums">
            У середньому · {summary.avgLikes} на твір
          </div>
        </div>

        <div className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent)]/50 hover:shadow-sm dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.48)]">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Коментарі та рецензії
          </div>
          <div className="mt-2 font-serif-display text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
            {summary.totalComments.toLocaleString('uk-UA')}
          </div>
          <div className="mt-2 pt-2.5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] tabular-nums">
            Рецензій на уривки · {summary.totalReviews}
          </div>
        </div>

        <div className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent)]/50 hover:shadow-sm dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.48)]">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Написаний обсяг
          </div>
          <div className="mt-2 font-serif-display text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
            {summary.totalWords.toLocaleString('uk-UA')} слів
          </div>
          <div className="mt-2 pt-2.5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] tabular-nums">
            Читачі профілю · {user.followersLabel}
          </div>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Engagement Dynamics Chart */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Динаміка активності
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                {activeBar
                  ? `${activeBar.label} · ${activeBar.value.toLocaleString('uk-UA')} ${metricUnitLabel}`
                  : 'Немає даних за обраний період'}
              </p>
            </div>

            <div
              role="group"
              aria-label="Метрика графіка"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 self-start sm:self-auto"
            >
              {(
                [
                  { id: 'reads', label: 'Прочитання' },
                  { id: 'likes', label: 'Вподобання' },
                  { id: 'comments', label: 'Коментарі' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMetric === m.id
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clean Bar Visualization */}
          <div className="mt-7">
            <div className="grid grid-flow-col auto-cols-fr items-end gap-2 sm:gap-3 h-48 pt-4 border-b border-[var(--border-hairline)] pb-2">
              {chartSeries.map((point, idx) => {
                const heightPct =
                  point.value === 0
                    ? 4
                    : Math.max(12, Math.round((point.value / maxChartValue) * 100));
                const isFocused = hoveredBarIdx === idx;

                return (
                  <button
                    key={point.label}
                    type="button"
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                    onFocus={() => setHoveredBarIdx(idx)}
                    onBlur={() => setHoveredBarIdx(null)}
                    className="group flex flex-col items-center justify-end h-full gap-2 focus:outline-none cursor-pointer"
                    aria-label={`${point.label}: ${point.value} ${metricUnitLabel}`}
                  >
                    <span
                      className={`text-[11px] font-medium tabular-nums transition-opacity ${
                        isFocused
                          ? 'opacity-100 text-[var(--text-primary)]'
                          : 'opacity-70 text-[var(--text-secondary)]'
                      }`}
                    >
                      {point.value}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-lg transition-all duration-200 ${
                          isFocused
                            ? 'bg-[var(--accent)]'
                            : 'bg-[var(--tag-bg)] group-hover:bg-[var(--accent)]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-3 pt-2.5 text-center">
              {chartSeries.map((point, idx) => (
                <span
                  key={point.label}
                  className={`text-xs tabular-nums ${
                    hoveredBarIdx === idx
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {point.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Format Distribution + Personal Reading Activity */}
        <section className="lg:col-span-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 flex flex-col justify-between space-y-6">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              Розподіл за форматами
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Частка кожного жанру у вашій бібліотеці
            </p>

            <div className="mt-4 space-y-3.5">
              {formatBreakdown.map((item) => (
                <div key={item.kind} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {item.count} творів · {item.likes} вподобань ({item.share}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#E8AF52] transition-all duration-300"
                      style={{ width: `${Math.max(item.count > 0 ? 6 : 0, item.share)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-hairline)]">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Ваша читацька активність
            </h4>

            <dl className="mt-3 divide-y divide-[var(--border-hairline)] text-xs">
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Прочитано розділів книг</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {readerActivity.totalReadChapters} ({readerActivity.booksWithProgress} кн.)
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Збережено у закладки</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {readerActivity.bookmarkedWorks}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Залишено коментарів і рецензій</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {readerActivity.authoredComments}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Відстежувані автори</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {readerActivity.followedAuthors} з {authors.length}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      {/* Popular Author Tags */}
      {tagStats.length > 0 && (
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Найпопулярніші теми у ваших текстах
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Теги, які приносять найбільше читацьких відгуків
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-1 border-t border-[var(--border-hairline)] pt-3">
            {tagStats.map((t) => (
              <div
                key={t.tag}
                className="flex items-center justify-between py-2.5 border-b border-[var(--border-hairline)]/60 text-xs"
              >
                <span className="font-semibold text-[var(--accent)]">{t.tag}</span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {t.worksCount} тв. · {t.likes} вподобань
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Works Performance Table */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              Статистика за кожним твором
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Натисніть на рядок, щоб відкрити твір або продовжити чернетку
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              placeholder="Фільтр за назвою або тегом..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-9 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {tableRows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              За обраними фільтрами творів не знайдено.
            </p>
            <button
              type="button"
              onClick={() => {
                setKindFilter('all');
                setTableQuery('');
              }}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              Скинути фільтри
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <th className="py-3 pl-6 pr-3">
                    <button
                      type="button"
                      onClick={() => handleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                    >
                      <span>Твір</span>
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">Формат · Статус</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('words')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer ml-auto"
                    >
                      <span>Обсяг</span>
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('reads')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer ml-auto"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>Читання</span>
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('likes')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer ml-auto"
                    >
                      <Heart className="h-3 w-3" />
                      <span>Вподобання</span>
                    </button>
                  </th>
                  <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('comments')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer ml-auto"
                    >
                      <MessageSquare className="h-3 w-3" />
                      <span>Відгуки</span>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                {tableRows.map((row) => {
                  const { work } = row;
                  return (
                    <tr
                      key={work.id}
                      onClick={(e) => {
                        if (work.isDraft) {
                          onEditDraft(work);
                          return;
                        }
                        const r = e.currentTarget.getBoundingClientRect();
                        onSelectWork(work, {
                          left: r.left,
                          top: r.top,
                          width: r.width,
                          height: r.height,
                        });
                      }}
                      className="group hover:bg-[var(--bg-canvas)]/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3 max-w-[300px]">
                        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          <span className="truncate">{work.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                        <span>{formatKindLabel(work.kind)}</span>
                        {work.genre && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{work.genre}</span>
                          </>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span>{work.isDraft ? 'Чернетка' : work.publishedAt}</span>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {row.words} сл.
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {work.isDraft ? '—' : row.reads.toLocaleString('uk-UA')}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {work.isDraft ? '—' : row.likes.toLocaleString('uk-UA')}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {work.isDraft
                          ? '—'
                          : `${row.totalCommentsCount} (${row.excerptReviewsCount} рец.)`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
