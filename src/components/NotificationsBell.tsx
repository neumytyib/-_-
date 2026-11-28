import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, MessageCircle, Settings2, Sparkles } from 'lucide-react';
import { SystemNotification } from '../types';

interface NotificationsBellProps {
  notifications: SystemNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectNotification: (notification: SystemNotification) => void;
}

export const NotificationsBell: React.FC<NotificationsBellProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const getCategoryMeta = (category: SystemNotification['category']) => {
    switch (category) {
      case 'editorial':
        return { label: 'Редакція', Icon: Sparkles };
      case 'activity':
        return { label: 'Події', Icon: MessageCircle };
      default:
        return { label: 'Система', Icon: Settings2 };
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Системні сповіщення${unreadCount > 0 ? ` (${unreadCount} непрочитаних)` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Системні сповіщення"
        className={`group relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
          isOpen
            ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
            : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent)]'
        }`}
      >
        <Bell className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold leading-none text-[var(--accent-fg)] tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Системні сповіщення"
          className="animate-ui-dropdown absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-xl dark:shadow-[0_16px_38px_rgba(0,0,0,0.68)] z-40"
        >
          <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Системні сповіщення
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-md bg-[var(--tag-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--tag-text)] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Прочитати всі</span>
              </button>
            )}
          </div>

          <div className="relative z-10 max-h-[380px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {notifications.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-[var(--text-secondary)]">
                Нових системних сповіщень поки немає.
              </div>
            ) : (
              notifications.map((item) => {
                const { label, Icon } = getCategoryMeta(item.category);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onMarkRead(item.id);
                      onSelectNotification(item);
                      setIsOpen(false);
                    }}
                    className={`group w-full px-4 py-3.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/75 cursor-pointer ${
                      !item.isRead ? 'bg-[var(--tag-bg)]/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 transition-transform duration-150 group-hover:translate-x-0.5">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          !item.isRead
                            ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                          <span className="font-medium">{label}</span>
                          <span className="shrink-0 tabular-nums">{item.time}</span>
                        </div>

                        <p
                          className={`mt-0.5 text-xs leading-snug ${
                            !item.isRead
                              ? 'font-semibold text-[var(--text-primary)]'
                              : 'font-medium text-[var(--text-primary)]'
                          }`}
                        >
                          {item.title}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
