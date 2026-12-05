import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiRequest, getStoredToken } from '../lib/api';
import type { AppNotification } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  lastLiveEventAt: number;
}

const NotificationsContext = createContext<
  NotificationsContextValue | undefined
>(undefined);

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastLiveEventAt, setLastLiveEventAt] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest<{
        notifications: AppNotification[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore transient fetch errors
    }
  }, [user]);

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    if (!user) return;
    const token = getStoredToken();
    if (!token) return;

    const es = new EventSource(
      `/api/events?token=${encodeURIComponent(token)}`
    );

    es.addEventListener('notification', (event) => {
      try {
        const raw = JSON.parse((event as MessageEvent).data) as {
          id: number;
          complaint_id: number | null;
          title: string;
          message: string;
          type: 'info' | 'success' | 'warning' | 'error';
          is_read: number;
          email_sent: number;
          created_at: string;
        };

        const item: AppNotification = {
          id: raw.id,
          complaintId: raw.complaint_id,
          title: raw.title,
          message: raw.message,
          type: raw.type || 'info',
          isRead: Boolean(raw.is_read),
          emailSent: Boolean(raw.email_sent),
          createdAt: raw.created_at,
        };

        setNotifications((prev) => [item, ...prev].slice(0, 50));
        setUnreadCount((c) => c + 1);
        showToast(item.title, item.type, item.message);
      } catch {
        void refreshNotifications();
      }
    });

    es.addEventListener('complaint_created', () => {
      setLastLiveEventAt(Date.now());
    });

    es.addEventListener('complaint_updated', () => {
      setLastLiveEventAt(Date.now());
    });

    return () => {
      es.close();
    };
  }, [user, refreshNotifications, showToast]);

  const markAsRead = useCallback(async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        lastLiveEventAt,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      'useNotifications must be used within NotificationsProvider'
    );
  }
  return ctx;
}
