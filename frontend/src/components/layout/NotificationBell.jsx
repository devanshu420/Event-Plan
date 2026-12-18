import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { eventService } from '../../services/eventService';

function formatRelativeTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function NotificationBell() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const containerRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await eventService.getMyNotifications();
      const list = res.notifications || [];
      setNotifications(list);
      setUnreadCount(
        typeof res.unreadCount === 'number'
          ? res.unreadCount
          : list.filter((n) => !n.readAt).length
      );
    } catch {
      // Non-blocking polling failure
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, 30000);

    const onFocus = () => fetchNotifications();
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleToggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && isAuthenticated) {
      setLoading(true);
      try {
        await fetchNotifications();
      } finally {
        setLoading(false);
      }
    }
  };

  const resolveDestination = (n) => {
    if (n.link) return n.link;
    if (n.metadata?.link) return n.metadata.link;
    const type = String(n.eventType || '').toUpperCase();
    const role = String(user?.role || '').toUpperCase();
    if (type.includes('VENDOR')) return '/vendor/dashboard';
    if (type === 'NEW_ENQUIRY') return role === 'EVENT_MANAGER' ? '/event-manager/dashboard' : '/admin/dashboard';
    if (type.includes('PASSWORD') || type.includes('EMAIL')) return '/profile';
    return role === 'ADMIN' ? '/admin/dashboard' : '/my-events';
  };

  const handleNotificationClick = async (n) => {
    const id = n.id || n._id;
    const wasUnread = !n.readAt;
    if (wasUnread) {
      setNotifications((prev) =>
        prev.map((item) =>
          (item.id || item._id) === id ? { ...item, readAt: new Date().toISOString() } : item
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      eventService.markNotificationRead(id).catch(() => {});
    }
    setOpen(false);
    navigate(resolveDestination(n));
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await eventService.markAllNotificationsRead();
      const now = new Date().toISOString();
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || now })));
      setUnreadCount(0);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className="relative min-w-[40px] min-h-[40px] lg:w-9 lg:h-9 inline-flex items-center justify-center rounded-full text-[#171717] hover:bg-[#EAE2D5]/70 transition-colors cursor-pointer"
      >
        <Bell className="w-[19px] h-[19px]" aria-hidden="true" />
        {isAuthenticated && unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C9A66B] text-[#171717] text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[#F8F5EF]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications panel"
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 max-h-[75dvh] flex flex-col rounded-2xl bg-[#FFFFFF] border border-[#EAE2D5] shadow-xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#EAE2D5] bg-[#F8F5EF]/70 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-base font-medium text-[#171717]">
                Notifications
              </h2>
              {isAuthenticated && (
                <p className="text-[11px] text-[#77716A]">
                  {unreadCount > 0
                    ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
                    : 'All caught up'}
                </p>
              )}
            </div>

            {isAuthenticated && unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="min-h-[32px] px-2.5 rounded-md text-xs font-medium text-[#171717] hover:bg-[#EAE2D5]/60 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
                <span>{markingAll ? 'Marking...' : 'Mark all read'}</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EAE2D5]/70">
            {!isAuthenticated ? (
              <div className="p-6 text-center space-y-3">
                <Bell className="w-8 h-8 text-[#C9A66B] mx-auto" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-[#171717]">
                    Sign in to view notifications
                  </p>
                  <p className="mt-1 text-xs text-[#77716A]">
                    Receive live booking updates, quotation alerts, and vendor responses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/login');
                  }}
                  className="min-h-[40px] px-4 rounded-lg bg-[#171717] text-[#FFFFFF] text-xs font-medium cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#77716A]">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Bell className="w-7 h-7 text-[#C9A66B]/70 mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-[#171717]">No notifications yet</p>
                <p className="text-xs text-[#77716A]">
                  Booking, quotation, and account updates will appear here.
                </p>
              </div>
            ) : (
              notifications.map((n) => {
                const isUnread = !n.readAt;
                return (
                  <button
                    key={n.id || n._id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                      isUnread
                        ? 'bg-[#F8F5EF] hover:bg-[#EAE2D5]/55 border-l-2 border-[#C9A66B]'
                        : 'bg-[#FFFFFF] hover:bg-[#F8F5EF]/50'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        isUnread ? 'bg-[#C9A66B]' : 'bg-transparent'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs leading-snug ${
                            isUnread ? 'font-semibold text-[#171717]' : 'font-medium text-[#171717]/85'
                          }`}
                        >
                          {n.subject || n.eventType?.replace(/_/g, ' ')}
                        </p>
                        <span className="text-[10px] text-[#77716A] whitespace-nowrap shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#77716A] line-clamp-2 leading-relaxed">
                        {n.message}
                      </p>
                      <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#171717]/70">
                        <span>Open details</span>
                        <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                      </span>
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
}
