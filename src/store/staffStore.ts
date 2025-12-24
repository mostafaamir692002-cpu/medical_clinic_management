import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  branch_id?: string;
  email?: string;
}

interface StaffState {
  staff: StaffMember[];
  loading: boolean;
  fetchStaff: () => Promise<void>;
  createStaff: (s: Omit<StaffMember, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateStaff: (id: string, updates: Partial<StaffMember>) => Promise<{ success: boolean; error?: string }>;
}

export const useStaffStore = create<StaffState>()(
  devtools((set, get) => ({
    staff: [],
    loading: false,

    fetchStaff: async () => {
      try {
        set({ loading: true });
        // TODO: real query
        set({ staff: [], loading: false });
      } catch (err) {
        console.error('fetchStaff error', err);
        set({ loading: false });
      }
    },

    createStaff: async (s) => {
      try {
        set({ loading: true });
        const newS = { ...s, id: Date.now().toString() };
        set((state) => ({ staff: [...state.staff, newS], loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },

    updateStaff: async (id, updates) => {
      try {
        set({ loading: true });
        set((state) => ({ staff: state.staff.map(s => s.id === id ? { ...s, ...updates } : s), loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },
  }), { name: 'staff-store' })
);
