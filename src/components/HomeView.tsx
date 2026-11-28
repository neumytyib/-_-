import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Hash,
  Heart,
  Moon,
  Palette,
  Plus,
  Quote,
  Search,
  Shuffle,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { POPULAR_TOPICS } from '../data/literaryCatalog';
import {
  Author,
  BookGenre,
  BookOriginRect,
  HomeCategoryFilter,
  ThemeMode,
  UserProfile,
  WorkItem,
} from '../types';
import { HorizontalCarousel } from './HorizontalCarousel';
import { InteractiveDiscoveryCard } from './InteractiveDiscoveryCard';
import { ArticleCard, BookCard, PoemCard } from './WorkCards';

interface HomeViewProps {
  works: WorkItem[];
  authors: Author[];
  user: UserProfile;
  theme: ThemeMode;
  readChaptersByBook: Record<string, string[]>;
  onToggleTheme: () => void;
  onOpenCustomizer: () => void;
  onToggleFollow: (authorId: string) => void;
  onSelectWork: (work: WorkItem, originRect?: BookOriginRect) => void;
  onToggleLike: (workId: string) => void;
  onToggleBookmark: (workId: string) => void;
  onQuickSearch: (query: string) => void;
  onOpenProfile: () => void;
  onCreatePoetryCollection: () => void;
  notificationSlot?: React.ReactNode;
}

const BOOK_GENRE_LIST: BookGenre[] = [
  'Романи',
  'Фентезі',
  'Детективи',
  'Поезія',
  'Есеї',
];

export const HomeView: React.FC<HomeViewProps> = ({
  works,
  authors,
  user,
  theme,
  readChaptersByBook,
  onToggleTheme,
  onOpenCustomizer,
  onToggleFollow,
  onSelectWork,
  onToggleLike,
  onToggleBookmark,
  onQuickSearch,
  onOpenProfile,
  onCreatePoetryCollection,
  notificationSlot,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<HomeCategoryFilter>('all');
  const [selectedBookGenre, setSelectedBookGenre] = useState<'all' | BookGenre>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const firstName = user.name.split(' ')[0] || user.name;
  const hour = new Date().getHours();
  const greetingPrefix =
    hour >= 5 && hour < 12
      ? 'Доброго ранку'
      : hour >= 12 && hour < 17
        ? 'Добрий день'
        : hour >= 17 && hour < 23
          ? 'Добрий вечір'
          : 'Доброї ночі';

  const publishedWorks = works.filter((w) => !w.isDraft);
  const filteredWorks = activeTag
    ? publishedWorks.filter((w) => w.tags.includes(activeTag))
    : publishedWorks;

  const articles = filteredWorks.filter((w) => w.kind === 'article');
  const poems = filteredWorks.filter((w) => w.kind === 'poem');
  const poetryCollections = filteredWorks.filter((w) => Boolean(w.isPoetryCollection));
  const topPoemsMonth = useMemo(
    () => [...poems].sort((a, b) => b.likes - a.likes),
    [poems],
  );
  const allBooks = filteredWorks.filter((w) => w.kind === 'book');

  const booksByGenre = useMemo(() => {
    return BOOK_GENRE_LIST.map((genre) => ({
      genre,
      items: allBooks.filter((b) => b.genre === genre),
    }));
  }, [allBooks]);

  const uncategorizedBooks = useMemo(
    () =>
      allBooks.filter(
        (b) => !b.genre || !BOOK_GENRE_LIST.includes(b.genre),
      ),
    [allBooks],
  );

  const visibleGenreGroups = useMemo(() => {
    if (selectedBookGenre === 'all') {
      return booksByGenre.filter((group) => group.items.length > 0);
    }
    return booksByGenre.filter((group) => group.genre === selectedBookGenre);
  }, [booksByGenre, selectedBookGenre]);

  const filterTabs: Array<{ id: HomeCategoryFilter; label: string }> = [
    { id: 'all', label: 'Усе' },
    { id: 'poem', label: 'Вірші' },
    { id: 'collection', label: 'Збірки' },
    { id: 'article', label: 'Статті' },
    { id: 'book', label: 'Книги' },
  ];

  const quoteWorks = useMemo(
    () => publishedWorks.filter((w) => w.kind === 'poem' || w.kind === 'book'),
    [publishedWorks],
  );

  const todayInfo = useMemo(() => {
    const now = new Date();
    const localDayNumber = Math.floor(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
    );
    const label = new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'long',
    }).format(now);
    return { localDayNumber, label };
  }, []);

  const activeQuoteWork =
    quoteWorks.length > 0
      ? quoteWorks[Math.abs(todayInfo.localDayNumber) % quoteWorks.length]
      : null;

  const handleRandomWork = (e: React.MouseEvent<HTMLButtonElement>) => {
    const pool = filteredWorks.length > 0 ? filteredWorks : publishedWorks;
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const r = e.currentTarget.getBoundingClientRect();
    onSelectWork(chosen, {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onQuickSearch(searchInput.trim());
    }
  };

  return (
    <div className="flex-1 min-w-0">
      {/* Top Search Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md px-5 sm:px-8 py-3.5">
        <div className="mx-auto max-w-[1280px] flex items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Пошук віршів, статей, книг та авторів (натисніть /)"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] py-2 pl-11 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCustomizer}
              aria-label="Налаштувати кольори інтерфейсу"
              title="Налаштувати кольори інтерфейсу"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--accent)] cursor-pointer"
            >
              <Palette className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Перемкнути тему"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Відкрити профіль"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--tag-bg)] text-sm font-semibold text-[var(--tag-text)] hover:ring-2 hover:ring-[var(--accent)] transition-all cursor-pointer"
            >
              {user.initial}
            </button>

            {notificationSlot}
          </div>
        </div>
      </header>

      {/* Main Content + Right Discovery Rail */}
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-7 pb-24 lg:pb-12 flex flex-col xl:flex-row gap-8 items-start">
        {/* Main Feed Column with Horizontal Carousels */}
        <div className="flex-1 min-w-0 w-full">
          {/* Greeting */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {greetingPrefix}, {firstName === 'Олена' ? 'Олено' : firstName}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Вибрані вірші, статті та книги українських авторів
            </p>
          </div>

          {/* Interactive Mood Picker & Continue Reading */}
          <InteractiveDiscoveryCard
            works={works}
            readChaptersByBook={readChaptersByBook}
            onSelectWork={onSelectWork}
            onToggleBookmark={onToggleBookmark}
          />

          {/* Interactive Filter Bar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 max-w-full overflow-x-auto no-scrollbar">
              {filterTabs.map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/65'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTag && (
                <div className="animate-ui-dropdown inline-flex items-center gap-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--tag-bg)] px-3 py-1.5 text-xs font-medium text-[var(--tag-text)]">
                  <span>Тема: {activeTag}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTag(null)}
                    aria-label="Скинути тему"
                    className="hover:opacity-75 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleRandomWork}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:-translate-y-0.5 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-200 group-hover:rotate-12" />
                <span>Випадковий твір</span>
              </button>
            </div>
          </div>

          {/* Carousels */}
          <div className="space-y-9">
            {(categoryFilter === 'all' || categoryFilter === 'poem') &&
              topPoemsMonth.length > 0 && (
                <HorizontalCarousel
                  title="Топ віршів місяця"
                  subtitle="Найкраще за вподобаннями"
                  actionLabel="Усі"
                  onActionClick={() => setCategoryFilter('poem')}
                  scrollStep={300}
                >
                  {topPoemsMonth.map((poem, index) => (
                    <PoemCard
                      key={`top-${poem.id}`}
                      item={poem}
                      rank={index + 1}
                      onSelect={onSelectWork}
                      onToggleLike={onToggleLike}
                      onToggleBookmark={onToggleBookmark}
                    />
                  ))}
                </HorizontalCarousel>
              )}

            {(categoryFilter === 'all' || categoryFilter === 'article') &&
              articles.length > 0 && (
                <HorizontalCarousel
                  title="Статті"
                  subtitle={`${articles.length} публікацій`}
                  actionLabel="Усі"
                  onActionClick={() => setCategoryFilter('article')}
                  scrollStep={320}
                >
                  {articles.map((article) => (
                    <ArticleCard
                      key={article.id}
                      item={article}
                      onSelect={onSelectWork}
                      onToggleLike={onToggleLike}
                      onToggleBookmark={onToggleBookmark}
                    />
                  ))}
                </HorizontalCarousel>
              )}

            {(categoryFilter === 'all' || categoryFilter === 'poem') && poems.length > 0 && (
              <HorizontalCarousel
                title="Вірші"
                subtitle={`${poems.length} поезій`}
                actionLabel="Усі"
                onActionClick={() => setCategoryFilter('poem')}
                scrollStep={300}
              >
                {poems.map((poem) => (
                  <PoemCard
                    key={poem.id}
                    item={poem}
                    onSelect={onSelectWork}
                    onToggleLike={onToggleLike}
                    onToggleBookmark={onToggleBookmark}
                  />
                ))}
              </HorizontalCarousel>
            )}

            {(categoryFilter === 'all' ||
              categoryFilter === 'collection' ||
              categoryFilter === 'poem') &&
              poetryCollections.length > 0 && (
                <HorizontalCarousel
                  title="Збірки віршів"
                  subtitle={`${poetryCollections.length} збірок`}
                  actionLabel={categoryFilter === 'collection' ? undefined : 'Усі'}
                  onActionClick={
                    categoryFilter === 'collection'
                      ? undefined
                      : () => setCategoryFilter('collection')
                  }
                  extraAction={
                    <button
                      type="button"
                      onClick={onCreatePoetryCollection}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>Створити збірку</span>
                    </button>
                  }
                  scrollStep={320}
                >
                  {poetryCollections.map((collection) => (
                    <BookCard
                      key={collection.id}
                      item={collection}
                      onSelect={onSelectWork}
                      onToggleBookmark={onToggleBookmark}
                    />
                  ))}
                </HorizontalCarousel>
              )}

            {(categoryFilter === 'all' || categoryFilter === 'book') &&
              allBooks.length > 0 && (
                <div className="space-y-7 pt-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                        Книги
                      </h2>
                      <span className="text-xs text-[var(--text-secondary)]">
                        За жанрами
                      </span>
                    </div>

                    {/* Genre Subcategory Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedBookGenre('all')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedBookGenre === 'all'
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Усі жанри
                      </button>

                      {BOOK_GENRE_LIST.map((genre) => {
                        const active = selectedBookGenre === genre;
                        return (
                          <button
                            key={genre}
                            type="button"
                            onClick={() => setSelectedBookGenre(genre)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {genre}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {visibleGenreGroups.map(
                    ({ genre, items }) =>
                      items.length > 0 && (
                        <HorizontalCarousel
                          key={genre}
                          title={genre}
                          subtitle={`${items.length} книг`}
                          actionLabel={selectedBookGenre === genre ? 'Усі жанри' : 'Обрати'}
                          onActionClick={() =>
                            setSelectedBookGenre(
                              selectedBookGenre === genre ? 'all' : genre,
                            )
                          }
                          scrollStep={340}
                        >
                          {items.map((book) => (
                            <BookCard
                              key={book.id}
                              item={book}
                              onSelect={onSelectWork}
                              onToggleBookmark={onToggleBookmark}
                            />
                          ))}
                        </HorizontalCarousel>
                      ),
                  )}

                  {selectedBookGenre !== 'all' &&
                    visibleGenreGroups.every((g) => g.items.length === 0) && (
                      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          У жанрі «{selectedBookGenre}» поки немає книг за обраним фільтром.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedBookGenre('all')}
                          className="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                        >
                          Показати всі жанри
                        </button>
                      </div>
                    )}

                  {selectedBookGenre === 'all' && uncategorizedBooks.length > 0 && (
                    <HorizontalCarousel
                      title="Нові видання"
                      subtitle={`${uncategorizedBooks.length} книг`}
                      actionLabel="Усі"
                      onActionClick={() => setCategoryFilter('book')}
                      scrollStep={340}
                    >
                      {uncategorizedBooks.map((book) => (
                        <BookCard
                          key={book.id}
                          item={book}
                          onSelect={onSelectWork}
                          onToggleBookmark={onToggleBookmark}
                        />
                      ))}
                    </HorizontalCarousel>
                  )}
                </div>
              )}

            {filteredWorks.length === 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-10 text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  За темою «{activeTag}» поки немає творів у цій категорії.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTag(null);
                    setCategoryFilter('all');
                  }}
                  className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  Показати всю добірку
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Authors & Popular Topics */}
        <aside className="w-full xl:w-[292px] shrink-0 space-y-6">
          {/* Authors for you */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)] mb-4">
              <Users className="h-4 w-4 text-[var(--accent)]" />
              <span>Автори для вас</span>
            </h2>
            <div className="space-y-2">
              {authors.slice(0, 3).map((author) => (
                <div
                  key={author.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-1.5 -mx-1.5 py-1.5 transition-colors hover:bg-[var(--bg-subtle)]/55"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-[#FDFDFF]"
                      style={{ backgroundColor: author.avatarBg }}
                    >
                      {author.initial}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {author.name}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {author.handle}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFollow(author.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      author.isFollowed
                        ? 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        : 'bg-[var(--tag-bg)] text-[var(--tag-text)] hover:brightness-95'
                    }`}
                  >
                    {author.isFollowed ? 'Стежите' : 'Стежити'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Popular Topics */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)] mb-3.5">
              <Hash className="h-4 w-4 text-[var(--accent)]" />
              <span>Популярні теми</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {POPULAR_TOPICS.map((topic) => {
                const isSelected = activeTag === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setActiveTag(isSelected ? null : topic)}
                    className={`rounded-lg border px-3 py-1 text-xs font-medium transition-all hover:-translate-y-0.5 whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border-hairline)] bg-[var(--tag-bg)] text-[var(--tag-text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quote of the Day (Fixed 1 per calendar day) */}
          {activeQuoteWork && (
            <div className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  <Quote className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Рядок дня</span>
                </h2>
                <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {todayInfo.label}
                </span>
              </div>

              <blockquote className="font-serif-display italic text-[17px] leading-relaxed text-[var(--text-primary)]">
                «{activeQuoteWork.excerpt}»
              </blockquote>

              <div className="text-xs text-[var(--text-secondary)] truncate">
                — {activeQuoteWork.authorName} · {activeQuoteWork.title}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => onToggleLike(activeQuoteWork.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors active:scale-95 cursor-pointer ${
                    activeQuoteWork.isLiked
                      ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${activeQuoteWork.isLiked ? 'fill-current animate-icon-pop' : ''}`}
                  />
                  <span className="tabular-nums">{activeQuoteWork.likes}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    const card = e.currentTarget.closest('.interactive-card');
                    const r = card?.getBoundingClientRect();
                    onSelectWork(
                      activeQuoteWork,
                      r
                        ? { left: r.left, top: r.top, width: r.width, height: r.height }
                        : undefined,
                    );
                  }}
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  <span>Читати</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
