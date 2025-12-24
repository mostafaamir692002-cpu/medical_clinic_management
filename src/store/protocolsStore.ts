import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface Protocol {
  id: string;
  title: string;
  description?: string;
  number_of_sessions: number;
  base_price: number;
  allowed_discounts: number;
  requires_manager_approval: boolean;
  procedure_types: string[];
  created_at: string;
}

interface ProtocolsState {
  protocols: Protocol[];
  loading: boolean;
  fetchProtocols: () => Promise<void>;
  createProtocol: (p: Omit<Protocol, 'id' | 'created_at'>) => Promise<{ success: boolean; error?: string }>;
  updateProtocol: (id: string, updates: Partial<Protocol>) => Promise<{ success: boolean; error?: string }>;
}

export const useProtocolsStore = create<ProtocolsState>()(
  devtools((set, get) => ({
    protocols: [],
    loading: false,

    fetchProtocols: async () => {
      try {
        set({ loading: true });
        // TODO: real query
        set({ protocols: [], loading: false });
      } catch (err) {
        console.error('fetchProtocols error', err);
        set({ loading: false });
      }
    },

    createProtocol: async (p) => {
      try {
        set({ loading: true });
        const newP = { ...p, id: Date.now().toString(), created_at: new Date().toISOString() };
        set((state) => ({ protocols: [...state.protocols, newP], loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },

    updateProtocol: async (id, updates) => {
      try {
        set({ loading: true });
        set((state) => ({ protocols: state.protocols.map(p => p.id === id ? { ...p, ...updates } : p), loading: false }));
        return { success: true };
      } catch (err: any) {
        set({ loading: false });
        return { success: false, error: err.message };
      }
    },
  }), { name: 'protocols-store' })
);
