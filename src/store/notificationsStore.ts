import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  payload: any;
  read: boolean;
  created_at: string;
}

interface NotificationsState {
  notifications: NotificationItem[];
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  pushNotification: (n: NotificationItem) => void;
}

export const useNotificationsStore = create<NotificationsState>()(
  devtools((set, get) => ({
    notifications: [],
    loading: false,

    fetchNotifications: async () => {
      try {
        set({ loading: true });
        // TODO: implement real fetch
        set({ notifications: [], loading: false });
      } catch (err) {
        console.error('fetchNotifications error', err);
        set({ loading: false });
      }
    },

    markAsRead: async (id) => {
      set((state) => ({ notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n) }));
    },

    pushNotification: (n) => set((state) => ({ notifications: [n, ...state.notifications] })),
  }), { name: 'notifications-store' })
);
