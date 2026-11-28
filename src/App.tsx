import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AuthMode, AuthPage } from './components/AuthPage';
import { BookDetailView } from './components/BookDetailView';
import { BookOpeningTransition } from './components/BookOpeningTransition';
import { ChatsView } from './components/ChatsView';
import { CollectionKind, CollectionsPanel } from './components/CollectionsPanel';
import { ContentProtectionShield } from './components/ContentProtectionShield';
import { EditorView } from './components/EditorView';
import { FallingMapleLeaves } from './components/FallingMapleLeaves';
import { HomeView } from './components/HomeView';
import { NotificationsBell } from './components/NotificationsBell';
import { PoetryCollectionModal } from './components/PoetryCollectionModal';
import { ProfileView } from './components/ProfileView';
import { ReaderModal } from './components/ReaderModal';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { SearchView } from './components/SearchView';
import { Sidebar } from './components/Sidebar';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import {
  INITIAL_AUTHORS,
  INITIAL_CHATS,
  INITIAL_COMMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_READ_CHAPTERS,
  INITIAL_WORKS,
} from './data/literaryCatalog';
import { resolveThemeVariables } from './data/themePresets';
import { validateWorkItemForPublish } from './utils/textFilter';
import {
  Author,
  BookOriginRect,
  ChatThread,
  NavTab,
  SystemNotification,
  ThemeCustomization,
  ThemeMode,
  UserProfile,
  WorkComment,
  WorkItem,
  WorkKind,
} from './types';

const GUEST_PROFILE: UserProfile = {
  id: 'guest',
  name: 'Гість',
  handle: '@guest',
  initial: 'Г',
  city: 'Україна',
  bio: 'Ви переглядаєте бібліотеку у гостьовому режимі. Увійдіть або зареєструйтеся, щоб публікувати власні твори.',
  worksCount: 0,
  followersLabel: '0',
  followingCount: 0,
  isGuest: true,
};

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('chornylo-theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [customization, setCustomization] = useState<ThemeCustomization>(() => {
    try {
      const saved = localStorage.getItem('chornylo-palette');
      const migrated = localStorage.getItem('chornylo-autumn-default-v1');
      if (saved) {
        const parsed = JSON.parse(saved) as ThemeCustomization;
        if (!migrated && parsed.paletteId === 'lavender') {
          localStorage.setItem('chornylo-autumn-default-v1', '1');
          return { paletteId: 'autumn' };
        }
        return parsed;
      }
      localStorage.setItem('chornylo-autumn-default-v1', '1');
    } catch {
      // ignore invalid saved state
    }
    return { paletteId: 'autumn' };
  });

  const [customizerOpen, setCustomizerOpen] = useState(false);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authScreenMode, setAuthScreenMode] = useState<AuthMode | null>('login');
  const [hasEnteredApp, setHasEnteredApp] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeCollection, setActiveCollection] = useState<CollectionKind>('saved');
  const [user, setUser] = useState<UserProfile>(GUEST_PROFILE);
  const [authors, setAuthors] = useState<Author[]>(INITIAL_AUTHORS);
  const [works, setWorks] = useState<WorkItem[]>(() => {
    const defaultLiked = ['poem-1', 'art-2', 'book-f1'];
    const defaultSaved = ['book-r1', 'art-1', 'poem-2'];
    let likedIds = defaultLiked;
    let savedIds = defaultSaved;
    let customWorks: WorkItem[] = [];

    try {
      const storedLiked = localStorage.getItem('chornylo-liked-ids');
      if (storedLiked) likedIds = JSON.parse(storedLiked) as string[];
      const storedSaved = localStorage.getItem('chornylo-saved-ids');
      if (storedSaved) savedIds = JSON.parse(storedSaved) as string[];
      const storedCustom = localStorage.getItem('chornylo-custom-works');
      if (storedCustom) {
        const parsed = JSON.parse(storedCustom) as WorkItem[];
        if (Array.isArray(parsed)) customWorks = parsed;
      }
    } catch {
      // ignore invalid storage
    }

    const customById = new Map(customWorks.map((w) => [w.id, w]));
    const initialIds = new Set(INITIAL_WORKS.map((w) => w.id));
    const newCustomWorks = customWorks.filter((w) => !initialIds.has(w.id));
    const mergedInitial = INITIAL_WORKS.map((w) => customById.get(w.id) || w);

    const likedSet = new Set(likedIds);
    const savedSet = new Set(savedIds);
    return [...newCustomWorks, ...mergedInitial].map((w) => ({
      ...w,
      isLiked: likedSet.has(w.id),
      isBookmarked: savedSet.has(w.id),
    }));
  });
  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  const [activeChatId, setActiveChatId] = useState<string>(INITIAL_CHATS[0].id);
  const [notifications, setNotifications] = useState<SystemNotification[]>(
    INITIAL_NOTIFICATIONS,
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [readingWork, setReadingWork] = useState<WorkItem | null>(null);
  const [openBookId, setOpenBookId] = useState<string | null>(null);
  const [openingBook, setOpeningBook] = useState<{
    book: WorkItem;
    originRect?: BookOriginRect;
  } | null>(null);
  const bookOpenTimersRef = useRef<number[]>([]);
  const [readChaptersByBook, setReadChaptersByBook] = useState<
    Record<string, string[]>
  >(() => {
    try {
      const saved = localStorage.getItem('chornylo-read-chapters');
      if (saved) return JSON.parse(saved) as Record<string, string[]>;
    } catch {
      // ignore invalid storage
    }
    return INITIAL_READ_CHAPTERS;
  });
  const [commentsByWork, setCommentsByWork] = useState<
    Record<string, WorkComment[]>
  >(() => {
    try {
      const saved = localStorage.getItem('chornylo-comments');
      if (saved) return JSON.parse(saved) as Record<string, WorkComment[]>;
    } catch {
      // ignore invalid storage
    }
    return INITIAL_COMMENTS;
  });
  const [userRatingsByBook, setUserRatingsByBook] = useState<
    Record<string, number>
  >(() => {
    try {
      const saved = localStorage.getItem('chornylo-book-ratings');
      if (saved) return JSON.parse(saved) as Record<string, number>;
    } catch {
      // ignore invalid storage
    }
    return {};
  });
  const [editorInitialKind, setEditorInitialKind] = useState<WorkKind>('poem');
  const [editingDraft, setEditingDraft] = useState<WorkItem | null>(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<WorkItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');

    const vars = resolveThemeVariables(customization, theme);
    root.style.setProperty('--bg-canvas', vars.bgCanvas);
    root.style.setProperty('--bg-card', vars.bgCard);
    root.style.setProperty('--bg-subtle', vars.bgSubtle);
    root.style.setProperty('--border-hairline', vars.borderHairline);
    root.style.setProperty('--text-primary', vars.textPrimary);
    root.style.setProperty('--text-secondary', vars.textSecondary);
    root.style.setProperty('--accent', vars.accent);
    root.style.setProperty('--accent-hover', vars.accentHover);
    root.style.setProperty('--accent-fg', vars.accentFg);
    root.style.setProperty('--tag-bg', vars.tagBg);
    root.style.setProperty('--tag-text', vars.tagText);

    try {
      localStorage.setItem('chornylo-theme', theme);
      localStorage.setItem('chornylo-palette', JSON.stringify(customization));
    } catch {
      // ignore storage errors
    }
  }, [theme, customization]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const handleBlockedCopy = useCallback(() => {
    showToast('Копіювання тексту з сайту заборонено');
  }, [showToast]);

  const unreadChatsCount = chats.reduce((sum, t) => sum + (t.unreadCount > 0 ? 1 : 0), 0);

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        'chornylo-read-chapters',
        JSON.stringify(readChaptersByBook),
      );
    } catch {
      // ignore storage errors
    }
  }, [readChaptersByBook]);

  useEffect(() => {
    try {
      localStorage.setItem('chornylo-comments', JSON.stringify(commentsByWork));
    } catch {
      // ignore storage errors
    }
  }, [commentsByWork]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'chornylo-book-ratings',
        JSON.stringify(userRatingsByBook),
      );
    } catch {
      // ignore storage errors
    }
  }, [userRatingsByBook]);

  const clearBookOpenTimers = useCallback(() => {
    bookOpenTimersRef.current.forEach((id) => window.clearTimeout(id));
    bookOpenTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearBookOpenTimers();
  }, [clearBookOpenTimers]);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        clearBookOpenTimers();
        setOpeningBook(null);
        setOpenBookId(null);
        setReadingWork(null);
        setActiveTab('search');
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [clearBookOpenTimers]);

  const handleStartBookReading = useCallback(
    (book: WorkItem, originRect?: BookOriginRect) => {
      setReadingWork(null);
      clearBookOpenTimers();

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion || openBookId === book.id) {
        setOpeningBook(null);
        setOpenBookId(book.id);
        return;
      }

      setOpeningBook({ book, originRect });
      const switchTimer = window.setTimeout(() => {
        setOpenBookId(book.id);
      }, 1280);
      const finishTimer = window.setTimeout(() => {
        setOpeningBook((current) =>
          current?.book.id === book.id ? null : current,
        );
      }, 1780);
      bookOpenTimersRef.current = [switchTimer, finishTimer];
    },
    [clearBookOpenTimers, openBookId],
  );

  const handleSelectWork = (work: WorkItem, _originRect?: BookOriginRect) => {
    clearBookOpenTimers();
    setOpeningBook(null);
    setReadingWork(work);
  };

  const handleRateBook = useCallback(
    (bookId: string, rating: number) => {
      setUserRatingsByBook((prev) => {
        const next = { ...prev };
        if (rating <= 0) {
          delete next[bookId];
        } else {
          next[bookId] = rating;
        }
        return next;
      });
      showToast(
        rating > 0
          ? `Ваша оцінка: ${rating} з 5`
          : 'Оцінку книги знято',
      );
    },
    [showToast],
  );

  const handleToggleChapterRead = (
    bookId: string,
    chapterId: string,
    forceRead?: boolean,
  ) => {
    setReadChaptersByBook((prev) => {
      const current = prev[bookId] || [];
      const alreadyRead = current.includes(chapterId);
      const shouldBeRead = forceRead !== undefined ? forceRead : !alreadyRead;
      const next = shouldBeRead
        ? alreadyRead
          ? current
          : [...current, chapterId]
        : current.filter((id) => id !== chapterId);
      return { ...prev, [bookId]: next };
    });
  };

  const handleAddComment = (
    workId: string,
    payload: {
      text: string;
      quoteExcerpt?: string;
      chapterId?: string;
      chapterTitle?: string;
    },
  ) => {
    const newComment: WorkComment = {
      id: `cmt-${Date.now()}`,
      authorId: user.id,
      authorName: user.name,
      authorInitial: user.initial,
      text: payload.text,
      createdAt: 'Щойно',
      quoteExcerpt: payload.quoteExcerpt,
      chapterId: payload.chapterId,
      chapterTitle: payload.chapterTitle,
    };
    setCommentsByWork((prev) => ({
      ...prev,
      [workId]: [newComment, ...(prev[workId] || [])],
    }));
    showToast(
      payload.quoteExcerpt
        ? 'Рецензію на уривок опубліковано'
        : 'Коментар додано',
    );
  };

  const handleSelectNotification = (notification: SystemNotification) => {
    if (notification.targetWorkId) {
      const target = works.find((w) => w.id === notification.targetWorkId);
      if (target) {
        handleSelectWork(target);
        return;
      }
    }
    if (notification.targetTab) {
      setOpenBookId(null);
      setActiveTab(notification.targetTab);
    }
  };

  const handleToggleFollow = (authorId: string) => {
    setAuthors((prev) =>
      prev.map((a) => (a.id === authorId ? { ...a, isFollowed: !a.isFollowed } : a)),
    );
  };

  const handleToggleLike = (workId: string) => {
    setWorks((prev) => {
      const next = prev.map((w) => {
        if (w.id !== workId) return w;
        const liked = !w.isLiked;
        return {
          ...w,
          isLiked: liked,
          likes: liked ? w.likes + 1 : Math.max(0, w.likes - 1),
        };
      });
      try {
        localStorage.setItem(
          'chornylo-liked-ids',
          JSON.stringify(next.filter((w) => w.isLiked).map((w) => w.id)),
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setReadingWork((prev) => {
      if (!prev || prev.id !== workId) return prev;
      const liked = !prev.isLiked;
      return {
        ...prev,
        isLiked: liked,
        likes: liked ? prev.likes + 1 : Math.max(0, prev.likes - 1),
      };
    });
  };

  const handleToggleBookmark = (workId: string) => {
    setWorks((prev) => {
      const next = prev.map((w) =>
        w.id === workId ? { ...w, isBookmarked: !w.isBookmarked } : w,
      );
      try {
        localStorage.setItem(
          'chornylo-saved-ids',
          JSON.stringify(next.filter((w) => w.isBookmarked).map((w) => w.id)),
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setReadingWork((prev) =>
      prev && prev.id === workId ? { ...prev, isBookmarked: !prev.isBookmarked } : prev,
    );
  };

  const handleSelectThread = (threadId: string) => {
    setActiveChatId(threadId);
    setChats((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t)),
    );
  };

  const handleSendMessage = (threadId: string, text: string) => {
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;

    setChats((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              lastMessagePreview: `Ти: ${text}`,
              lastTime: timeLabel,
              unreadCount: 0,
              isTyping: false,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'me',
                  text,
                  time: timeLabel,
                },
              ],
            }
          : t,
      ),
    );
  };

  const handleShareToChat = (work: WorkItem) => {
    const targetThreadId = activeChatId || chats[0].id;
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    const kindText =
      work.kind === 'poem'
        ? 'Вірш'
        : work.kind === 'article'
          ? 'Стаття'
          : work.isPoetryCollection
            ? 'Збірка віршів'
            : 'Книга';

    setChats((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              lastMessagePreview: `Поділився твором «${work.title}»`,
              lastTime: timeLabel,
              unreadCount: 0,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'me',
                  text: `Ділюся твором «${work.title}»`,
                  time: timeLabel,
                  sharedWork: {
                    workId: work.id,
                    title: work.title,
                    subtitle: `${kindText} · ${work.authorName}`,
                    coverImage: work.coverImage,
                  },
                },
              ],
            }
          : t,
      ),
    );

    setReadingWork(null);
    setOpenBookId(null);
    setActiveTab('chats');
    showToast(`Твір «${work.title}» надіслано в чат`);
  };

  const persistCustomWorks = useCallback((itemsToSave: WorkItem[]) => {
    try {
      const existingRaw = localStorage.getItem('chornylo-custom-works');
      const existing: WorkItem[] = existingRaw
        ? (JSON.parse(existingRaw) as WorkItem[])
        : [];
      const map = new Map(existing.map((w) => [w.id, w]));
      for (const item of itemsToSave) {
        map.set(item.id, item);
      }
      localStorage.setItem(
        'chornylo-custom-works',
        JSON.stringify(Array.from(map.values())),
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const handleOpenCollectionBuilder = (collection?: WorkItem) => {
    setReadingWork(null);
    setEditingCollection(collection || null);
    setCollectionModalOpen(true);
  };

  const handleCreateWork = (kind: WorkKind) => {
    setOpenBookId(null);
    setEditingDraft(null);
    setEditorInitialKind(kind);
    setActiveTab('editor');
  };

  const handleEditDraft = (draft: WorkItem) => {
    if (draft.isPoetryCollection) {
      handleOpenCollectionBuilder(draft);
      return;
    }
    setOpenBookId(null);
    setEditingDraft(draft);
    setEditorInitialKind(draft.kind);
    setActiveTab('editor');
  };

  const handlePublishWork = (publishedItem: WorkItem) => {
    const validation = validateWorkItemForPublish(publishedItem);
    if (!validation.valid) {
      showToast(
        `Не можна опублікувати твір із символами: ${validation.forbiddenLetters.join(', ')}`,
      );
      return;
    }
    setWorks((prev) => {
      const exists = prev.some((w) => w.id === publishedItem.id);
      if (exists) {
        return prev.map((w) => (w.id === publishedItem.id ? publishedItem : w));
      }
      return [publishedItem, ...prev];
    });
    persistCustomWorks([publishedItem]);
    setUser((prev) => ({
      ...prev,
      worksCount: prev.worksCount + (editingDraft ? 0 : 1),
    }));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Опубліковано «${publishedItem.title}»`,
        description: 'Твір з’явився у загальній стрічці та доступний читачам.',
        time: 'Щойно',
        isRead: false,
        category: 'system',
        targetWorkId: publishedItem.id,
      },
      ...prev,
    ]);
    setEditingDraft(null);
    setOpenBookId(null);
    setActiveTab('home');
    showToast(`Опубліковано: «${publishedItem.title}»`);
  };

  const handleSaveDraft = (draftItem: WorkItem) => {
    setWorks((prev) => {
      const exists = prev.some((w) => w.id === draftItem.id);
      if (exists) {
        return prev.map((w) => (w.id === draftItem.id ? draftItem : w));
      }
      return [draftItem, ...prev];
    });
    persistCustomWorks([draftItem]);
    setEditingDraft(null);
    setOpenBookId(null);
    setActiveTab('profile');
    showToast('Чернетку збережено в профілі');
  };

  const handlePublishPoetryCollection = (
    collectionItem: WorkItem,
    newlyCreatedPoems: WorkItem[],
  ) => {
    for (const item of [collectionItem, ...newlyCreatedPoems]) {
      const validation = validateWorkItemForPublish(item);
      if (!validation.valid) {
        showToast(
          `Не можна опублікувати збірку із символами: ${validation.forbiddenLetters.join(', ')}`,
        );
        return;
      }
    }

    const isUpdate = Boolean(editingCollection && !editingCollection.isDraft);
    const itemsToUpsert = [collectionItem, ...newlyCreatedPoems];

    setWorks((prev) => {
      const existingIds = new Set(prev.map((w) => w.id));
      const updated = prev.map((w) => {
        const replacement = itemsToUpsert.find((item) => item.id === w.id);
        return replacement || w;
      });
      const added = itemsToUpsert.filter((item) => !existingIds.has(item.id));
      return [...added, ...updated];
    });

    persistCustomWorks(itemsToUpsert);

    setUser((prev) => ({
      ...prev,
      worksCount:
        prev.worksCount +
        (isUpdate ? 0 : 1) +
        newlyCreatedPoems.length,
    }));

    if (!isUpdate) {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `Опубліковано збірку «${collectionItem.title}»`,
          description: `До збірки увійшло ${collectionItem.chapters?.length || 0} віршів.`,
          time: 'Щойно',
          isRead: false,
          category: 'system',
          targetWorkId: collectionItem.id,
        },
        ...prev,
      ]);
    }

    setCollectionModalOpen(false);
    setEditingCollection(null);
    if (openBookId !== collectionItem.id) {
      setOpenBookId(null);
      setActiveTab('home');
    }
    showToast(
      isUpdate
        ? `Збірку «${collectionItem.title}» оновлено`
        : `Опубліковано збірку: «${collectionItem.title}»`,
    );
  };

  const handleSavePoetryCollectionDraft = (
    draftItem: WorkItem,
    newlyCreatedPoems: WorkItem[],
  ) => {
    const itemsToUpsert = [draftItem, ...newlyCreatedPoems];
    setWorks((prev) => {
      const existingIds = new Set(prev.map((w) => w.id));
      const updated = prev.map((w) => {
        const replacement = itemsToUpsert.find((item) => item.id === w.id);
        return replacement || w;
      });
      const added = itemsToUpsert.filter((item) => !existingIds.has(item.id));
      return [...added, ...updated];
    });
    persistCustomWorks(itemsToUpsert);
    setCollectionModalOpen(false);
    setEditingCollection(null);
    setOpenBookId(null);
    setActiveTab('profile');
    showToast('Чернетку збірки збережено в профілі');
  };

  const handleOpenSharedWork = (workId: string, originRect?: BookOriginRect) => {
    const found = works.find((w) => w.id === workId);
    if (found) {
      handleSelectWork(found, originRect);
    }
  };

  const handleAuthSuccess = ({
    token,
    user: loggedUser,
  }: {
    token: string;
    user: UserProfile;
  }) => {
    setAuthToken(token);
    setUser(loggedUser);
    setAuthScreenMode(null);
    setHasEnteredApp(true);
    showToast(`Вітаємо, ${loggedUser.name}!`);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(GUEST_PROFILE);
    setOpenBookId(null);
    setReadingWork(null);
    setAuthScreenMode('login');
    showToast('Ви вийшли з акаунту');
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!authToken) {
      setUser((prev) => ({ ...prev, ...updates }));
      showToast('Профіль оновлено');
      return;
    }

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: updates.name,
          city: updates.city,
          bio: updates.bio,
        }),
      });
      const data = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        showToast(data.error || 'Не вдалося оновити профіль');
        return;
      }
      setUser(data.user);
      showToast('Профіль оновлено');
    } catch {
      showToast('Помилка з’єднання під час збереження профілю');
    }
  };

  const openBook = openBookId
    ? works.find((w) => w.id === openBookId && w.kind === 'book') || null
    : null;

  const notificationsBell = (
    <NotificationsBell
      notifications={notifications}
      onMarkRead={handleMarkNotificationRead}
      onMarkAllRead={handleMarkAllNotificationsRead}
      onSelectNotification={handleSelectNotification}
    />
  );

  if (authScreenMode !== null) {
    return (
      <>
        <AuthPage
          initialMode={authScreenMode}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
          }
          onAuthSuccess={handleAuthSuccess}
          onContinueAsGuest={() => {
            setAuthScreenMode(null);
            setHasEnteredApp(true);
          }}
          canReturnToApp={hasEnteredApp}
        />
        <ContentProtectionShield
          active={true}
          onBlockedCopy={handleBlockedCopy}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-5 z-50 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-md"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="relative min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      <FallingMapleLeaves theme={theme} />
      <ScrollProgressBar />

      {activeTab !== 'editor' && (
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setOpenBookId(null);
            setActiveTab(tab);
            if (tab === 'chats' && activeChatId) {
              handleSelectThread(activeChatId);
            }
          }}
          onCreateWork={handleCreateWork}
          onCreatePoetryCollection={() => handleOpenCollectionBuilder()}
          unreadChatsCount={unreadChatsCount}
          user={user}
          isAuthenticated={Boolean(authToken)}
          onOpenAuth={(mode = 'login') => setAuthScreenMode(mode)}
          onLogout={handleLogout}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
          }
          onOpenCustomizer={() => setCustomizerOpen(true)}
        />
      )}

      {!openBook && activeTab !== 'home' && activeTab !== 'editor' && (
        <div className="fixed top-3.5 right-5 z-30">
          {notificationsBell}
        </div>
      )}

      <div className="relative z-[1] flex-1 min-w-0 flex">
      {activeTab !== 'editor' && openBook ? (
        <BookDetailView
          book={openBook}
          readChapterIds={readChaptersByBook[openBook.id] || []}
          comments={commentsByWork[openBook.id] || []}
          userRating={userRatingsByBook[openBook.id] || 0}
          currentUserId={user.id}
          currentUserName={user.name}
          onEditCollection={(col) => handleOpenCollectionBuilder(col)}
          onRateBook={handleRateBook}
          onBack={() => setOpenBookId(null)}
          onToggleLike={handleToggleLike}
          onToggleBookmark={handleToggleBookmark}
          onShareToChat={handleShareToChat}
          onToggleChapterRead={handleToggleChapterRead}
          onAddComment={handleAddComment}
          notificationSlot={notificationsBell}
        />
      ) : (
        <>
          {activeTab === 'home' && (
            <HomeView
              works={works}
              authors={authors}
              user={user}
              theme={theme}
              readChaptersByBook={readChaptersByBook}
              onToggleTheme={() =>
                setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              onOpenCustomizer={() => setCustomizerOpen(true)}
              onToggleFollow={handleToggleFollow}
              onSelectWork={handleSelectWork}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onQuickSearch={(q) => {
                setSearchQuery(q);
                setActiveTab('search');
              }}
              onOpenProfile={() => setActiveTab('profile')}
              onCreatePoetryCollection={() => handleOpenCollectionBuilder()}
              notificationSlot={notificationsBell}
            />
          )}

          {activeTab === 'search' && (
            <SearchView
              initialQuery={searchQuery}
              works={works}
              authors={authors}
              onToggleFollow={handleToggleFollow}
              onSelectWork={handleSelectWork}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {activeTab === 'chats' && (
            <ChatsView
              threads={chats}
              activeThreadId={activeChatId}
              onSelectThread={handleSelectThread}
              onSendMessage={handleSendMessage}
              onOpenSharedWork={handleOpenSharedWork}
              works={works}
            />
          )}

          {activeTab === 'collections' && (
            <div className="flex-1 min-w-0 px-5 sm:px-8 py-7 pb-24 lg:pb-12">
              <div className="mx-auto max-w-[1160px]">
                <CollectionsPanel
                  works={works}
                  activeCollection={activeCollection}
                  onChangeCollection={setActiveCollection}
                  onSelectWork={handleSelectWork}
                  onToggleLike={handleToggleLike}
                  onToggleBookmark={handleToggleBookmark}
                  onBrowseLibrary={() => setActiveTab('home')}
                />
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileView
              user={user}
              isAuthenticated={Boolean(authToken)}
              works={works}
              authors={authors}
              commentsByWork={commentsByWork}
              readChaptersByBook={readChaptersByBook}
              onUpdateProfile={handleUpdateProfile}
              onSelectWork={handleSelectWork}
              onEditDraft={handleEditDraft}
              onCreatePoetryCollection={() => handleOpenCollectionBuilder()}
              onEditPoetryCollection={(col) => handleOpenCollectionBuilder(col)}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onBrowseLibrary={() => setActiveTab('home')}
              onOpenAuth={(mode = 'login') => setAuthScreenMode(mode)}
              onLogout={handleLogout}
            />
          )}

          {activeTab === 'editor' && (
            <EditorView
              initialKind={editorInitialKind}
              editingDraft={editingDraft}
              user={user}
              onClose={() => {
                setEditingDraft(null);
                setActiveTab('home');
              }}
              onPublish={handlePublishWork}
              onSaveDraft={handleSaveDraft}
            />
          )}
        </>
      )}
      </div>

      <ReaderModal
        work={readingWork}
        comments={readingWork ? commentsByWork[readingWork.id] || [] : []}
        userRating={readingWork ? userRatingsByBook[readingWork.id] || 0 : 0}
        currentUserId={user.id}
        currentUserName={user.name}
        onEditCollection={(col) => handleOpenCollectionBuilder(col)}
        onRateBook={handleRateBook}
        onStartBookReading={handleStartBookReading}
        onClose={() => setReadingWork(null)}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onShareToChat={handleShareToChat}
        onAddComment={handleAddComment}
      />

      <PoetryCollectionModal
        isOpen={collectionModalOpen}
        user={user}
        works={works}
        editingCollection={editingCollection}
        onClose={() => {
          setCollectionModalOpen(false);
          setEditingCollection(null);
        }}
        onPublish={handlePublishPoetryCollection}
        onSaveDraft={handleSavePoetryCollectionDraft}
      />

      <ThemeCustomizerModal
        isOpen={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        customization={customization}
        onChangeCustomization={setCustomization}
      />

      <BookOpeningTransition
        book={openingBook?.book || null}
        originRect={openingBook?.originRect || null}
      />

      <ContentProtectionShield
        active={true}
        onBlockedCopy={handleBlockedCopy}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-5 z-50 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-md"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
