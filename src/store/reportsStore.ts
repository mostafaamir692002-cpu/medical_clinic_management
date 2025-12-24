import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { KPIItem } from '@/shared/types';

interface ReportsState {
  kpis: KPIItem[];
  trends: Record<string, number[]>;
  loading: boolean;
  fetchKpis: () => Promise<void>;
  fetchTrends: (key: string) => Promise<void>;
}

export const useReportsStore = create<ReportsState>()(
  devtools((set, get) => ({
    kpis: [],
    trends: {},
    loading: false,

    fetchKpis: async () => {
      try {
        set({ loading: true });
        // TODO: Implement real KPI queries
        const mock: KPIItem[] = [
          { key: 'daily_visits', value: 24, trend: 4 },
          { key: 'revenue_today', value: 5400, trend: -2 },
          { key: 'pending_approvals', value: 3, trend: 0 },
        ];
        set({ kpis: mock, loading: false });
      } catch (err) {
        console.error('fetchKpis error', err);
        set({ loading: false });
      }
    },

    fetchTrends: async (key) => {
      try {
        set({ loading: true });
        // TODO: query
        set((state) => ({ trends: { ...state.trends, [key]: [1,2,3,4,5] }, loading: false }));
      } catch (err) {
        console.error('fetchTrends error', err);
        set({ loading: false });
      }
    },
  }), { name: 'reports-store' })
);
