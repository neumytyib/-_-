export type ThemeMode = 'light' | 'dark';

export type NavTab = 'home' | 'search' | 'chats' | 'collections' | 'profile' | 'editor';

export type WorkKind = 'poem' | 'article' | 'book';

export type HomeCategoryFilter = 'all' | 'poem' | 'article' | 'book' | 'collection';

export type BookGenre = 'Романи' | 'Фентезі' | 'Детективи' | 'Поезія' | 'Есеї';

export type BookProgressStatus = 'completed' | 'in_progress' | 'abandoned';

export type VisibilityOption = 'Усім читачам' | 'Тільки підписникам' | 'Приватна чернетка';

export type ArticleBlockType = 'paragraph' | 'heading' | 'quote' | 'image' | 'divider';

export interface ArticleBlock {
  id: string;
  type: ArticleBlockType;
  content: string;
  caption?: string;
}

export interface BookChapter {
  id: string;
  title: string;
  content: string;
  blocks?: ArticleBlock[];
  wordCount: number;
  status: 'published' | 'draft';
}

export type ThemePaletteId =
  | 'autumn'
  | 'lavender'
  | 'sage'
  | 'rose'
  | 'sky'
  | 'stone'
  | 'custom';

export interface ThemeVariables {
  bgCanvas: string;
  bgCard: string;
  bgSubtle: string;
  borderHairline: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentHover: string;
  accentFg: string;
  tagBg: string;
  tagText: string;
}

export interface PalettePreset {
  id: Exclude<ThemePaletteId, 'custom'>;
  name: string;
  description: string;
  light: ThemeVariables;
  dark: ThemeVariables;
}

export interface ThemeCustomization {
  paletteId: ThemePaletteId;
  customAccent?: string;
  customCanvas?: string;
  customCard?: string;
}

export interface Author {
  id: string;
  name: string;
  handle: string;
  initial: string;
  avatarBg: string;
  city: string;
  bio: string;
  worksCount: number;
  followersCount: string;
  followingCount: number;
  isFollowed: boolean;
}

export interface WorkItem {
  id: string;
  kind: WorkKind;
  isPoetryCollection?: boolean;
  collectionPoemIds?: string[];
  title: string;
  subtitle?: string;
  excerpt: string;
  body: string;
  articleBlocks?: ArticleBlock[];
  chapters?: BookChapter[];
  authorId: string;
  authorName: string;
  authorInitial: string;
  readTime?: string;
  genre?: BookGenre;
  coverImage?: string;
  bookSpineColor?: string;
  bookAccentColor?: string;
  bookStatus?: BookProgressStatus;
  ratingAverage?: number;
  ratingCount?: number;
  tags: string[];
  publishedAt: string;
  isDraft?: boolean;
  visibility?: VisibilityOption;
  likes: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export interface BookOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ChatSharedWork {
  workId: string;
  title: string;
  subtitle: string;
  coverImage?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other';
  senderName?: string;
  text: string;
  time: string;
  sharedWork?: ChatSharedWork;
}

export interface ChatThread {
  id: string;
  name: string;
  initial: string;
  isGroup?: boolean;
  isAuthor?: boolean;
  status: string;
  lastMessagePreview: string;
  lastTime: string;
  unreadCount: number;
  isTyping?: boolean;
  messages: ChatMessage[];
}

export type GenderOption = 'male' | 'female' | 'other';

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  initial: string;
  city: string;
  bio: string;
  email?: string;
  birthDate?: string;
  gender?: GenderOption;
  worksCount: number;
  followersLabel: string;
  followingCount: number;
  isGuest?: boolean;
}

export interface SystemNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  isRead: boolean;
  category: 'system' | 'editorial' | 'activity';
  targetWorkId?: string;
  targetTab?: NavTab;
}

export interface WorkComment {
  id: string;
  authorId: string;
  authorName: string;
  authorInitial: string;
  text: string;
  createdAt: string;
  quoteExcerpt?: string;
  chapterId?: string;
  chapterTitle?: string;
}

