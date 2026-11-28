import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search, Send } from 'lucide-react';
import { BookOriginRect, ChatThread, WorkItem } from '../types';

interface ChatsViewProps {
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onOpenSharedWork: (workId: string, originRect?: BookOriginRect) => void;
  works: WorkItem[];
}

type ChatFilter = 'all' | 'unread' | 'authors';

export const ChatsView: React.FC<ChatsViewProps> = ({
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onOpenSharedWork,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const [messageText, setMessageText] = useState('');
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === 'unread' && t.unreadCount === 0) return false;
      if (filter === 'authors' && !t.isAuthor) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [threads, filter, searchQuery]);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || filteredThreads[0] || threads[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed || !activeThread) return;
    onSendMessage(activeThread.id, trimmed);
    setMessageText('');
  };

  const handleChooseThread = (id: string) => {
    onSelectThread(id);
    setMobileThreadOpen(true);
  };

  return (
    <div className="flex-1 min-w-0 flex h-[calc(100vh-3.5rem)] lg:h-screen overflow-hidden">
      {/* Left Thread List */}
      <div
        className={`${
          mobileThreadOpen ? 'hidden md:flex' : 'flex'
        } relative overflow-hidden w-full md:w-[320px] lg:w-[340px] shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-card)]`}
      >
        <div className="relative z-10 p-5 pb-3.5 border-b border-[var(--border-hairline)] space-y-3.5">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Чати
          </h1>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук серед чатів"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1">
            {(
              [
                { id: 'all', label: 'Усі' },
                { id: 'unread', label: 'Непрочитані' },
                { id: 'authors', label: 'Автори' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto p-3 space-y-1">
          {filteredThreads.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
              Діалогів за запитом не знайдено.
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleChooseThread(thread.id)}
                  className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-transparent bg-[var(--tag-bg)]'
                      : 'border-transparent hover:bg-[var(--bg-subtle)] hover:translate-x-0.5'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-sm font-semibold text-[var(--tag-text)]">
                    {thread.initial}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold truncate text-[var(--text-primary)]">
                        {thread.name}
                      </span>
                      <span className="text-[11px] tabular-nums shrink-0 text-[var(--text-secondary)]">
                        {thread.lastTime}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span
                        className={`text-xs truncate ${
                          thread.isTyping
                            ? 'text-[var(--accent)] font-medium'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {thread.lastMessagePreview}
                      </span>
                      {thread.unreadCount > 0 && (
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-semibold tabular-nums text-[var(--accent-fg)] shrink-0">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Conversation Thread */}
      {activeThread && (
        <div
          className={`${
            mobileThreadOpen ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 flex-col bg-[var(--bg-canvas)]`}
        >
          {/* Thread Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-card)] px-5 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileThreadOpen(false)}
                aria-label="До списку чатів"
                className="md:hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-sm font-semibold text-[var(--tag-text)]">
                {activeThread.initial}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {activeThread.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  {activeThread.status}
                </div>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-4">
            {activeThread.messages.map((msg) => {
              const isMe = msg.sender === 'me';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  {msg.sharedWork && (
                    <button
                      type="button"
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        onOpenSharedWork(msg.sharedWork!.workId, {
                          left: r.left,
                          top: r.top,
                          width: r.width,
                          height: r.height,
                        });
                      }}
                      className="interactive-card mb-2 w-64 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-left transition-all hover:border-[var(--accent)] hover:shadow-md dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.52)] cursor-pointer"
                    >
                      {msg.sharedWork.coverImage ? (
                        <div className="h-28 w-full overflow-hidden">
                          <img
                            src={msg.sharedWork.coverImage}
                            alt={msg.sharedWork.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-20 w-full items-center justify-center bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                          <BookOpen className="h-6 w-6 opacity-50" />
                        </div>
                      )}
                      <div className="p-3">
                        <div className="font-serif-display text-base font-semibold text-[var(--text-primary)]">
                          {msg.sharedWork.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {msg.sharedWork.subtitle}
                        </div>
                      </div>
                    </button>
                  )}

                  <div
                    className={`max-w-md rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isMe
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <div
                      className={`mt-1 text-[10px] tabular-nums text-right ${
                        isMe ? 'opacity-75' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {msg.time}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="border-t border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 sm:px-6 py-3.5 flex items-center gap-3"
          >
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Напишіть повідомлення…"
              className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!messageText.trim()}
              aria-label="Надіслати повідомлення"
              className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
