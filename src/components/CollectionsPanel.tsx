import React, { useMemo, useState } from 'react';
import { Bookmark, Heart, Search, X } from 'lucide-react';
import { BookOriginRect, HomeCategoryFilter, WorkItem } from '../types';
import { ArticleCard, BookCard, PoemCard } from './WorkCards';

export type CollectionKind = 'saved' | 'liked';

interface CollectionsPanelProps {
  works: WorkItem[];
  activeCollection: CollectionKind;
  onChangeCollection?: (collection: CollectionKind) => void;
  showHeader?: boolean;
  showCollectionSwitch?: boolean;
  onSelectWork: (work: WorkItem, originRect?: BookOriginRect) => void;
  onToggleLike: (workId: string) => void;
  onToggleBookmark: (workId: string) => void;
  onBrowseLibrary?: () => void;
}

export const CollectionsPanel: React.FC<CollectionsPanelProps> = ({
  works,
  activeCollection,
  onChangeCollection,
  showHeader = true,
  showCollectionSwitch = true,
  onSelectWork,
  onToggleLike,
  onToggleBookmark,
  onBrowseLibrary,
}) => {
  const [kindFilter, setKindFilter] = useState<HomeCategoryFilter>('all');
  const [query, setQuery] = useState('');

  const publishedWorks = useMemo(
    () => works.filter((w) => !w.isDraft),
    [works],
  );

  const savedWorks = useMemo(
    () => publishedWorks.filter((w) => Boolean(w.isBookmarked)),
    [publishedWorks],
  );

  const likedWorks = useMemo(
    () => publishedWorks.filter((w) => Boolean(w.isLiked)),
    [publishedWorks],
  );

  const sourceList = activeCollection === 'saved' ? savedWorks : likedWorks;

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceList.filter((item) => {
      if (kindFilter === 'collection') {
        if (!item.isPoetryCollection) return false;
      } else if (kindFilter !== 'all' && item.kind !== kindFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sourceList, kindFilter, query]);

  const kindTabs: Array<{ id: HomeCategoryFilter; label: string }> = [
    { id: 'all', label: `Усі (${sourceList.length})` },
    {
      id: 'poem',
      label: `Вірші (${sourceList.filter((w) => w.kind === 'poem').length})`,
    },
    {
      id: 'collection',
      label: `Збірки (${sourceList.filter((w) => Boolean(w.isPoetryCollection)).length})`,
    },
    {
      id: 'article',
      label: `Статті (${sourceList.filter((w) => w.kind === 'article').length})`,
    },
    {
      id: 'book',
      label: `Книги (${sourceList.filter((w) => w.kind === 'book').length})`,
    },
  ];

  const isFiltering = kindFilter !== 'all' || query.trim().length > 0;

  return (
    <div className="space-y-6">
      {showHeader && (
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {activeCollection === 'saved' ? 'Збережені твори' : 'Вподобані твори'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {activeCollection === 'saved'
              ? 'Твори, які ви відклали до закладок для зручного повернення'
              : 'Поезії, статті та книги, які вам сподобались'}
          </p>
        </div>
      )}

      {/* Collection Switch + Format Filter + Search */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showCollectionSwitch && onChangeCollection && (
            <div
              role="tablist"
              aria-label="Колекції творів"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCollection === 'saved'}
                onClick={() => onChangeCollection('saved')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCollection === 'saved'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span className="tabular-nums">Збережені ({savedWorks.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeCollection === 'liked'}
                onClick={() => onChangeCollection('liked')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCollection === 'liked'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                <span className="tabular-nums">Вподобані ({likedWorks.length})</span>
              </button>
            </div>
          )}

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук у колекції…"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] pl-9 pr-8 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистити пошук"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Format Sub-filters */}
        <div className="relative inline-flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 w-fit max-w-full">
          {kindTabs.map((tab) => {
            const active = kindFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {filteredList.length === 0 ? (
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-10 text-center space-y-3">
          <div className="relative z-10 mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--tag-bg)] text-[var(--tag-text)] border border-[var(--border-hairline)]">
            {activeCollection === 'saved' ? (
              <Bookmark className="h-5 w-5" />
            ) : (
              <Heart className="h-5 w-5" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {isFiltering
                ? 'За обраним фільтром нічого не знайдено'
                : activeCollection === 'saved'
                  ? 'У вас поки немає збережених творів'
                  : 'У вас поки немає вподобаних творів'}
            </p>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              {isFiltering
                ? 'Спробуйте змінити формат або очистити рядок пошуку.'
                : activeCollection === 'saved'
                  ? 'Натискайте «Зберегти» під час читання віршів, статей чи книг, щоб швидко знаходити їх тут.'
                  : 'Ставте вподобайки творам під час читання — вони автоматично з’являться у цьому розділі.'}
            </p>
          </div>

          {isFiltering ? (
            <button
              type="button"
              onClick={() => {
                setKindFilter('all');
                setQuery('');
              }}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Скинути фільтри
            </button>
          ) : (
            onBrowseLibrary && (
              <button
                type="button"
                onClick={onBrowseLibrary}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Перейти до бібліотеки
              </button>
            )
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-5 items-start">
          {filteredList.map((item) => {
            const isBook = item.kind === 'book';
            return (
              <div key={item.id} className="relative group/col">
                {item.kind === 'article' ? (
                  <ArticleCard item={item} onSelect={onSelectWork} />
                ) : item.kind === 'poem' ? (
                  <PoemCard item={item} onSelect={onSelectWork} />
                ) : (
                  <BookCard item={item} onSelect={onSelectWork} />
                )}

                <button
                  type="button"
                  onClick={() =>
                    activeCollection === 'saved'
                      ? onToggleBookmark(item.id)
                      : onToggleLike(item.id)
                  }
                  title={
                    activeCollection === 'saved'
                      ? 'Прибрати зі збережених'
                      : 'Прибрати з вподобаних'
                  }
                  aria-label={
                    activeCollection === 'saved'
                      ? `Прибрати «${item.title}» зі збережених`
                      : `Прибрати «${item.title}» з вподобаних`
                  }
                  className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)]/92 text-[var(--accent)] shadow-xs backdrop-blur-xs transition-all hover:scale-110 active:scale-90 cursor-pointer ${
                    isBook ? 'right-2 top-2' : ''
                  }`}
                >
                  {activeCollection === 'saved' ? (
                    <Bookmark className="h-3.5 w-3.5 fill-current animate-icon-pop" />
                  ) : (
                    <Heart className="h-3.5 w-3.5 fill-current animate-icon-pop" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
