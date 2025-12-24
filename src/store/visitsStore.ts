import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { useInvoicesStore } from '@/store/invoicesStore';

export interface Visit {
  id: string;
  patient_id: string;
  doctor_id: string;
  visit_type: 'consultation' | 'injection' | 'follow_up' | 'session';
  status: 'scheduled' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled';
  branch_id: string;
  scheduled_date: string;
  checkin_at?: string | null;
  completed_at?: string | null;
  locked?: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Relations
  patient?: {
    id: string;
    full_name: string;
    phone: string;
  };
  doctor?: {
    id: string;
    name: string;
  };
  procedures?: Procedure[];
  vitals?: { bp?: string; hr?: number; temp?: number; spo2?: number }[];
}

export interface Procedure {
  id: string;
  visit_id: string;
  procedure_type: string;
  price: number;
  discount: number;
  is_free: boolean;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  requires_approval: boolean;
  approved_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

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

interface VisitsState {
  visits: Visit[];
  selectedVisit: Visit | null;
  protocols: Protocol[];
  loading: boolean;
  
  // Actions
  fetchVisits: (filters?: { patient_id?: string; doctor_id?: string; status?: string }) => Promise<void>;
  fetchProtocols: () => Promise<void>;
  createVisit: (visit: Omit<Visit, 'id' | 'created_at' | 'updated_at'>) => Promise<{ success: boolean; error?: string }>;
  updateVisit: (id: string, updates: Partial<Visit>) => Promise<{ success: boolean; error?: string }>;
  updateVisitStatus: (id: string, status: Visit['status']) => Promise<{ success: boolean; error?: string }>;
  addProcedureToVisit: (visitId: string, procedure: Omit<Procedure, 'id' | 'visit_id' | 'created_at' | 'updated_at'>) => Promise<{ success: boolean; error?: string }>;
  updateProcedure: (id: string, updates: Partial<Procedure>) => Promise<{ success: boolean; error?: string }>;
  selectVisit: (visit: Visit | null) => void;
}

export const useVisitsStore = create<VisitsState>()(
  devtools(
    (set, get) => ({
      visits: [],
      selectedVisit: null,
      protocols: [],
      loading: false,

      fetchVisits: async (filters) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase query with filters
          // Mock data for now
          const mockVisits: Visit[] = [
            {
              id: '1',
              patient_id: '1',
              doctor_id: '1',
              visit_type: 'consultation',
              status: 'scheduled',
              branch_id: '1',
              scheduled_date: '2024-12-24T10:00:00Z',
              notes: 'فحص أولي للركبة',
              created_at: '2024-12-23T20:00:00Z',
              updated_at: '2024-12-23T20:00:00Z',
              patient: {
                id: '1',
                full_name: 'أحمد محمد علي',
                phone: '+966501234567',
              },
              doctor: {
                id: '1',
                name: 'د. محمد الخبرة',
              },
              procedures: [
                {
                  id: '1',
                  visit_id: '1',
                  procedure_type: 'consultation',
                  price: 200,
                  discount: 0,
                  is_free: false,
                  status: 'pending',
                  requires_approval: false,
                  created_at: '2024-12-23T20:00:00Z',
                  updated_at: '2024-12-23T20:00:00Z',
                },
              ],
            },
            {
              id: '2',
              patient_id: '2',
              doctor_id: '1',
              visit_type: 'injection',
              status: 'in_progress',
              branch_id: '1',
              scheduled_date: '2024-12-23T14:00:00Z',
              notes: 'حقن البلازما الغنية بالصفائح الدموية',
              created_at: '2024-12-23T13:00:00Z',
              updated_at: '2024-12-23T14:00:00Z',
              patient: {
                id: '2',
                full_name: 'فاطمة أحمد السالم',
                phone: '+966502345678',
              },
              doctor: {
                id: '1',
                name: 'د. محمد الخبرة',
              },
              procedures: [
                {
                  id: '2',
                  visit_id: '2',
                  procedure_type: 'prp_injection',
                  price: 800,
                  discount: 100,
                  is_free: false,
                  status: 'in_progress',
                  requires_approval: true,
                  created_at: '2024-12-23T13:00:00Z',
                  updated_at: '2024-12-23T14:00:00Z',
                },
              ],
            },
          ];

          set({ visits: mockVisits, loading: false });
        } catch (error) {
          set({ loading: false });
          console.error('Error fetching visits:', error);
        }
      },

      fetchProtocols: async () => {
        try {
          // TODO: Implement Supabase query
          const mockProtocols: Protocol[] = [
            {
              id: '1',
              title: 'بروتوكول حقن البلازما الغنية بالصفائح الدموية',
              description: 'سلسلة من 5 حقن للعلاج بالبلازما',
              number_of_sessions: 5,
              base_price: 4000,
              allowed_discounts: 500,
              requires_manager_approval: true,
              procedure_types: ['prp_injection'],
              created_at: '2024-12-23T20:00:00Z',
            },
            {
              id: '2',
              title: 'بروتوكول العلاج الطبيعي',
              description: 'برنامج علاج طبيعي شامل',
              number_of_sessions: 10,
              base_price: 2000,
              allowed_discounts: 200,
              requires_manager_approval: false,
              procedure_types: ['physiotherapy'],
              created_at: '2024-12-23T20:00:00Z',
            },
          ];

          set({ protocols: mockProtocols });
        } catch (error) {
          console.error('Error fetching protocols:', error);
        }
      },

      createVisit: async (visitData) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase insert
          const newVisit: Visit = {
            ...visitData,
            id: Date.now().toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          set((state) => ({
            visits: [...state.visits, newVisit],
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      updateVisit: async (id, updates) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase update
          set((state) => ({
            visits: state.visits.map((visit) =>
              visit.id === id
                ? { ...visit, ...updates, updated_at: new Date().toISOString() }
                : visit
            ),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      updateVisitStatus: async (id, status) => {
        return get().updateVisit(id, { status });
      },

      addProcedureToVisit: async (visitId, procedureData) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase insert
          const newProcedure: Procedure = {
            ...procedureData,
            id: Date.now().toString(),
            visit_id: visitId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          set((state) => ({
            visits: state.visits.map((visit) =>
              visit.id === visitId
                ? {
                    ...visit,
                    procedures: [...(visit.procedures || []), newProcedure],
                  }
                : visit
            ),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      updateProcedure: async (id, updates) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase update
          set((state) => ({
            visits: state.visits.map((visit) => ({
              ...visit,
              procedures: visit.procedures?.map((procedure) =>
                procedure.id === id
                  ? { ...procedure, ...updates, updated_at: new Date().toISOString() }
                  : procedure
              ),
            })),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      // New utility actions for common workflows
      fetchVisitById: async (id) => {
        try {
          set({ loading: true });
          // TODO: Use a Supabase single select query
          const found = get().visits.find((v) => v.id === id) || null;
          set({ loading: false });
          return found;
        } catch (error) {
          set({ loading: false });
          console.error('Error fetching visit by id:', error);
          return null;
        }
      },

      checkInVisit: async (id, receptionistId) => {
        try {
          set({ loading: true });
          // TODO: Supabase update to set checkin_at and status
          set((state) => ({
            visits: state.visits.map((v) =>
              v.id === id ? { ...v, status: 'checked_in', checkin_at: new Date().toISOString(), updated_at: new Date().toISOString() } : v
            ),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      completeVisit: async (id) => {
        try {
          set({ loading: true });
          // Basic validation: ensure at least one procedure exists or notes are present
          const visit = get().visits.find((v) => v.id === id);
          if (!visit) return { success: false, error: 'Visit not found' };

          // Example validation: visit cannot be completed if there are pending procedures
          const hasPending = (visit.procedures || []).some((p) => p.status !== 'completed' && p.status !== 'cancelled');
          if (hasPending) return { success: false, error: 'Some procedures are still pending' };

          set((state) => ({
            visits: state.visits.map((v) =>
              v.id === id ? { ...v, status: 'completed', completed_at: new Date().toISOString(), locked: true, updated_at: new Date().toISOString() } : v
            ),
            loading: false,
          }));

          // Trigger invoice generation (uses invoices store)
          try {
            await useInvoicesStore.getState().generateInvoiceFromVisit(id);
          } catch (err) {
            console.warn('Invoice generation failed after visit completion:', err);
            // do not fail visit completion due to invoice errors; surface to UI if needed
          }

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      lockVisit: async (id, lock = true) => {
        try {
          set({ loading: true });
          set((state) => ({
            visits: state.visits.map((v) => (v.id === id ? { ...v, locked: lock, updated_at: new Date().toISOString() } : v)),
            loading: false,
          }));
          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      selectVisit: (visit) => set({ selectedVisit: visit }),
    }),
    {
      name: 'visits-store',
    }
  )
);