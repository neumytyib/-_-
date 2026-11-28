import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  Feather,
  FileText,
  Home,
  Library,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Palette,
  Plus,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { NavTab, ThemeMode, UserProfile, WorkKind } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onCreateWork: (kind: WorkKind) => void;
  onCreatePoetryCollection: () => void;
  unreadChatsCount: number;
  user: UserProfile;
  isAuthenticated: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenCustomizer: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onCreateWork,
  onCreatePoetryCollection,
  unreadChatsCount,
  user,
  isAuthenticated,
  onOpenAuth,
  onLogout,
  theme,
  onToggleTheme,
  onOpenCustomizer,
}) => {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Головна', icon: <Home className="h-[18px] w-[18px]" /> },
    { id: 'search', label: 'Пошук', icon: <Search className="h-[18px] w-[18px]" /> },
    {
      id: 'chats',
      label: 'Чати',
      icon: <MessageCircle className="h-[18px] w-[18px]" />,
      badge: unreadChatsCount > 0 ? unreadChatsCount : undefined,
    },
    { id: 'collections', label: 'Обране', icon: <Bookmark className="h-[18px] w-[18px]" /> },
    { id: 'profile', label: 'Профіль', icon: <User className="h-[18px] w-[18px]" /> },
  ];

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="relative z-20 hidden lg:flex w-[228px] shrink-0 flex-col justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-card)]/96 backdrop-blur-xs px-4 py-6">
        <div>
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="group mb-7 flex items-center gap-2.5 px-2 text-left cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--tag-bg)] text-[var(--tag-text)] shadow-xs transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
              <Feather className="h-4 w-4" />
            </span>
            <span className="font-serif-display text-2xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Чорнило
            </span>
          </button>

          {/* Navigation */}
          <nav aria-label="Головна навігація" className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`group w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--tag-bg)] text-[var(--tag-text)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:translate-x-0.5 hover:bg-[var(--bg-subtle)]/80 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <span className="transition-transform duration-150 group-hover:scale-110">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-semibold tabular-nums text-[var(--accent-fg)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Primary Create Action */}
          <div className="mt-6">
            <button
              type="button"
              aria-expanded={createMenuOpen}
              onClick={() => setCreateMenuOpen((prev) => !prev)}
              className="w-full flex items-center justify-between rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Plus className="h-4 w-4" />
                <span>Додати</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  createMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {createMenuOpen && (
              <div className="animate-ui-dropdown mt-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1.5 space-y-0.5 shadow-md dark:shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                <button
                  type="button"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onCreateWork('poem');
                  }}
                  className="group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card)] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <Feather className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-150 group-hover:-rotate-6" />
                  <span>Вірш</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onCreatePoetryCollection();
                  }}
                  className="group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card)] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <Library className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-150 group-hover:scale-110" />
                  <span>Збірка віршів</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onCreateWork('article');
                  }}
                  className="group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card)] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-150 group-hover:scale-110" />
                  <span>Стаття</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onCreateWork('book');
                  }}
                  className="group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card)] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-150 group-hover:scale-110" />
                  <span>Книга</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Controls: Theme Switch, Customizer + Profile */}
        <div className="space-y-2.5 pt-4 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="group flex-1 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5 text-[var(--accent)] shrink-0 transition-transform duration-200 group-hover:-rotate-12" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[var(--accent)] shrink-0 transition-transform duration-200 group-hover:rotate-45" />
              )}
              <span className="truncate">
                {theme === 'light' ? 'Темна тема' : 'Світла тема'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCustomizer}
              title="Налаштувати кольори інтерфейсу"
              aria-label="Налаштувати кольори інтерфейсу"
              className="group flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--accent)] transition-colors cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="w-full flex items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--tag-bg)] text-sm font-semibold text-[var(--tag-text)]">
              {user.initial}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {user.name}
              </div>
              <div className="text-xs text-[var(--text-secondary)] truncate">{user.handle}</div>
            </div>
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Вийти з акаунту</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--tag-bg)] px-3 py-2 text-xs font-semibold text-[var(--tag-text)] transition-colors cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" />
              <span>Увійти / Реєстрація</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Мобільна навігація"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-[var(--border-hairline)] bg-[var(--bg-card)]/95 backdrop-blur-md px-2"
      >
        {navItems
          .filter((item) => item.id !== 'collections')
          .map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute top-1 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-fg)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

        <button
          type="button"
          onClick={() => onCreateWork('poem')}
          className="flex items-center justify-center h-9 w-9 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          aria-label="Створити твір"
        >
          <Plus className="h-5 w-5" />
        </button>
      </nav>
    </>
  );
};
