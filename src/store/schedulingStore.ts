import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { CalendarEvent } from '@/shared/types';

interface SchedulingState {
  events: CalendarEvent[];
  loading: boolean;
  fetchEvents: (filters?: { doctor_id?: string; date_from?: string; date_to?: string }) => Promise<void>;
  createEvent: (event: Omit<CalendarEvent, 'id'>) => Promise<{ success: boolean; error?: string }>; 
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => Promise<{ success: boolean; error?: string }>;
  deleteEvent: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export const useSchedulingStore = create<SchedulingState>()(
  devtools((set, get) => ({
    events: [],
    loading: false,

    fetchEvents: async (filters) => {
      try {
        set({ loading: true });
        // TODO: Implement real query
        set({ events: [], loading: false });
      } catch (err) {
        console.error('fetchEvents error', err);
        set({ loading: false });
      }
    },

    createEvent: async (event) => {
      try {
        set({ loading: true });
        const newEvent = { ...event, id: Date.now().toString() };
        set((state) => ({ events: [...state.events, newEvent], loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },

    updateEvent: async (id, updates) => {
      try {
        set({ loading: true });
        set((state) => ({ events: state.events.map(e => e.id === id ? { ...e, ...updates } : e), loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },

    deleteEvent: async (id) => {
      try {
        set({ loading: true });
        set((state) => ({ events: state.events.filter(e => e.id !== id), loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },
  }), { name: 'scheduling-store' })
);
