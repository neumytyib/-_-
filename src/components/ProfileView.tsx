import React, { useState } from 'react';
import { BarChart3, BookOpen, Library, LogIn, LogOut, MapPin, Pencil, Plus, X } from 'lucide-react';
import { Author, BookOriginRect, GenderOption, UserProfile, WorkComment, WorkItem } from '../types';
import { CollectionsPanel } from './CollectionsPanel';
import { HorizontalCarousel } from './HorizontalCarousel';
import { ProfileStatsPanel } from './ProfileStatsPanel';
import { ArticleCard, BookCard, PoemCard } from './WorkCards';

interface ProfileViewProps {
  user: UserProfile;
  isAuthenticated: boolean;
  works: WorkItem[];
  authors: Author[];
  commentsByWork: Record<string, WorkComment[]>;
  readChaptersByBook: Record<string, string[]>;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSelectWork: (work: WorkItem, originRect?: BookOriginRect) => void;
  onEditDraft: (draft: WorkItem) => void;
  onCreatePoetryCollection: () => void;
  onEditPoetryCollection: (collection: WorkItem) => void;
  onToggleLike: (workId: string) => void;
  onToggleBookmark: (workId: string) => void;
  onBrowseLibrary: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
}

type ProfileTab =
  | 'all'
  | 'poem'
  | 'collection'
  | 'article'
  | 'book'
  | 'saved'
  | 'liked'
  | 'draft'
  | 'stats';

const GENDER_LABELS: Record<GenderOption, string> = {
  male: 'Чоловіча',
  female: 'Жіноча',
  other: 'Інше',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  isAuthenticated,
  works,
  authors,
  commentsByWork,
  readChaptersByBook,
  onUpdateProfile,
  onSelectWork,
  onEditDraft,
  onCreatePoetryCollection,
  onEditPoetryCollection,
  onToggleLike,
  onToggleBookmark,
  onBrowseLibrary,
  onOpenAuth,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('all');
  const [isEditing, setIsEditing] = useState(false);

  const [draftName, setDraftName] = useState(user.name);
  const [draftCity, setDraftCity] = useState(user.city);
  const [draftBio, setDraftBio] = useState(user.bio);

  const myWorks = works.filter((w) => w.authorId === user.id || w.authorName === user.name);
  const myPoems = myWorks.filter((w) => !w.isDraft && w.kind === 'poem');
  const myCollections = myWorks.filter((w) => !w.isDraft && Boolean(w.isPoetryCollection));
  const myDraftCollections = myWorks.filter((w) => w.isDraft && Boolean(w.isPoetryCollection));
  const myArticles = myWorks.filter((w) => !w.isDraft && w.kind === 'article');
  const myBooks = myWorks.filter((w) => !w.isDraft && w.kind === 'book' && !w.isPoetryCollection);
  const myDrafts = myWorks.filter((w) => w.isDraft);
  const savedWorksCount = works.filter((w) => !w.isDraft && w.isBookmarked).length;
  const likedWorksCount = works.filter((w) => !w.isDraft && w.isLiked).length;

  const totalLikes = myWorks.reduce((sum, item) => sum + item.likes, 0);
  const totalReadChapters = Object.values(readChaptersByBook).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'all', label: 'Усі твори' },
    { id: 'poem', label: 'Вірші' },
    { id: 'collection', label: `Збірки (${myCollections.length})` },
    { id: 'article', label: 'Статті' },
    { id: 'book', label: 'Книги' },
    { id: 'saved', label: `Збережені (${savedWorksCount})` },
    { id: 'liked', label: `Вподобані (${likedWorksCount})` },
    { id: 'draft', label: `Чернетки (${myDrafts.length})` },
    { id: 'stats', label: 'Статистика' },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: draftName.trim() || user.name,
      city: draftCity.trim() || user.city,
      bio: draftBio.trim() || user.bio,
      initial: (draftName.trim() || user.name).charAt(0).toUpperCase(),
    });
    setIsEditing(false);
  };

  return (
    <div className="flex-1 min-w-0 px-5 sm:px-8 py-7 pb-24 lg:pb-12">
      <div className="mx-auto max-w-[1160px] space-y-8">
        {/* Author Header */}
        <section className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 sm:p-8">
          <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-3xl font-semibold text-[var(--tag-text)] border border-[var(--border-hairline)]">
                {user.initial}
              </div>

              <div className="max-w-xl">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {user.name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--tag-text)]">{user.handle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {user.city}
                  </span>
                  {user.gender && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{GENDER_LABELS[user.gender]}</span>
                    </>
                  )}
                  {user.birthDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{user.birthDate}</span>
                    </>
                  )}
                </div>
                {user.email && (
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    {user.email}
                  </div>
                )}
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">
                  {user.bio}
                </p>

                {/* Tabular stats */}
                <div className="mt-5 flex flex-wrap items-center gap-7 pt-4 border-t border-[var(--border-hairline)]">
                  <div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {user.worksCount}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Твори</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {user.followersLabel}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Читачі</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {user.followingCount}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Підписки</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {totalLikes.toLocaleString('uk-UA')}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Вподобання</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {totalReadChapters}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">Прочитано розділів</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(user.name);
                      setDraftCity(user.city);
                      setDraftBio(user.bio);
                      setIsEditing(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Редагувати профіль</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab((prev) => (prev === 'stats' ? 'all' : 'stats'))
                    }
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'stats'
                        ? 'border border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                        : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>{activeTab === 'stats' ? 'До творів' : 'Статистика'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Вийти</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Увійти</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Реєстрація</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Profile Tabs */}
        <div className="relative flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 w-fit max-w-full">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Works Showcase */}
        <div className="space-y-9">
          {activeTab === 'all' &&
            myPoems.length === 0 &&
            myCollections.length === 0 &&
            myArticles.length === 0 &&
            myBooks.length === 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center space-y-3">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--tag-bg)] text-[var(--tag-text)] border border-[var(--border-hairline)]">
                  <Library className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    У вас поки немає опублікованих творів
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                    Напишіть свій перший вірш або зберіть власні поезії в окрему збірку та опублікуйте її для читачів.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCreatePoetryCollection}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Створити збірку віршів</span>
                </button>
              </div>
            )}

          {(activeTab === 'all' || activeTab === 'poem') && myPoems.length > 0 && (
            <HorizontalCarousel
              title="Вірші"
              subtitle={`${myPoems.length} творів`}
              actionLabel={activeTab === 'poem' ? undefined : 'Усі'}
              onActionClick={
                activeTab === 'poem' ? undefined : () => setActiveTab('poem')
              }
              extraAction={
                <button
                  type="button"
                  onClick={onCreatePoetryCollection}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Library className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Зібрати у збірку</span>
                </button>
              }
            >
              {myPoems.map((poem) => (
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

          {activeTab === 'all' && myCollections.length > 0 && (
            <HorizontalCarousel
              title="Збірки віршів"
              subtitle={`${myCollections.length} збірок`}
              actionLabel="Керувати"
              onActionClick={() => setActiveTab('collection')}
              extraAction={
                <button
                  type="button"
                  onClick={onCreatePoetryCollection}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Нова збірка</span>
                </button>
              }
            >
              {myCollections.map((collection) => (
                <BookCard
                  key={collection.id}
                  item={collection}
                  onSelect={onSelectWork}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </HorizontalCarousel>
          )}

          {activeTab === 'collection' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                    Мої збірки віршів
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Збирайте свої вірші у тематичні видання, змінюйте порядок і публікуйте для читачів
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onCreatePoetryCollection}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Створити збірку</span>
                </button>
              </div>

              {myCollections.length === 0 && myDraftCollections.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    У вас поки немає власних поетичних збірок
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                    Об’єднайте наявні вірші або напишіть нові у зручному конструкторі збірок.
                  </p>
                  <button
                    type="button"
                    onClick={onCreatePoetryCollection}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Зібрати першу збірку</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...myCollections, ...myDraftCollections].map((col) => (
                    <div
                      key={col.id}
                      className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 sm:p-5 flex gap-4 justify-between"
                    >
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--tag-text)]">
                              {col.isDraft ? 'Чернетка збірки' : 'Опубліковано'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {col.chapters?.length || 0} віршів
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-serif-display text-xl font-semibold text-[var(--text-primary)] truncate">
                            {col.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                            {col.excerpt}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                          {!col.isDraft && (
                            <button
                              type="button"
                              onClick={() => onSelectWork(col)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Читати</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditPoetryCollection(col)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>
                              {col.isDraft ? 'Редагувати й опублікувати' : 'Редагувати'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'article') && myArticles.length > 0 && (
            <HorizontalCarousel
              title="Статті"
              subtitle={`${myArticles.length} публікацій`}
              actionLabel="Усі"
              onActionClick={() => setActiveTab('article')}
            >
              {myArticles.map((article) => (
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

          {(activeTab === 'all' || activeTab === 'book') && myBooks.length > 0 && (
            <HorizontalCarousel
              title="Книги"
              subtitle={`${myBooks.length} видань`}
              actionLabel="Усі"
              onActionClick={() => setActiveTab('book')}
            >
              {myBooks.map((book) => (
                <BookCard
                  key={book.id}
                  item={book}
                  onSelect={onSelectWork}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </HorizontalCarousel>
          )}

          {activeTab === 'draft' && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Чернетки
              </h2>
              {myDrafts.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-secondary)]">
                  У вас поки немає збережених чернеток.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="interactive-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                          <span className="font-semibold text-[var(--tag-text)]">
                            {draft.kind === 'poem'
                              ? 'Вірш · Чернетка'
                              : draft.kind === 'article'
                                ? 'Стаття · Чернетка'
                                : draft.isPoetryCollection
                                  ? 'Збірка віршів · Чернетка'
                                  : 'Книга · Чернетка'}
                          </span>
                          <span>
                            {draft.visibility || 'Приватна чернетка'}
                          </span>
                        </div>
                        <h3 className="mt-3 font-serif-display text-xl font-semibold text-[var(--text-primary)]">
                          {draft.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                          {draft.body}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex justify-end">
                        <button
                          type="button"
                          onClick={() => onEditDraft(draft)}
                          className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Продовжити редагування
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'saved' && (
            <CollectionsPanel
              works={works}
              activeCollection="saved"
              showHeader={false}
              showCollectionSwitch={false}
              onSelectWork={onSelectWork}
              onToggleLike={onToggleLike}
              onToggleBookmark={onToggleBookmark}
              onBrowseLibrary={onBrowseLibrary}
            />
          )}

          {activeTab === 'liked' && (
            <CollectionsPanel
              works={works}
              activeCollection="liked"
              showHeader={false}
              showCollectionSwitch={false}
              onSelectWork={onSelectWork}
              onToggleLike={onToggleLike}
              onToggleBookmark={onToggleBookmark}
              onBrowseLibrary={onBrowseLibrary}
            />
          )}

          {activeTab === 'stats' && (
            <ProfileStatsPanel
              user={user}
              works={works}
              authors={authors}
              commentsByWork={commentsByWork}
              readChaptersByBook={readChaptersByBook}
              onSelectWork={onSelectWork}
              onEditDraft={onEditDraft}
            />
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="animate-ui-enter relative overflow-hidden w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 shadow-2xl dark:shadow-[0_24px_56px_rgba(0,0,0,0.75)]">
            <div className="relative z-10 flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Редагувати профіль
              </h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="relative z-10 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Ім’я та прізвище
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Місто
                </label>
                <input
                  type="text"
                  value={draftCity}
                  onChange={(e) => setDraftCity(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Про себе
                </label>
                <textarea
                  rows={3}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Зберегти
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
