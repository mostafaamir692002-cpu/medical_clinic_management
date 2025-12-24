import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { supabase, invokeFunction } from '@/lib/supabaseClient';

export interface Approval {
  id: string;
  type: 'discount' | 'free_session' | 'special_procedure' | 'pricing_override';
  requested_by: string;
  approved_by?: string;
  approved: boolean | null; // null = pending, true = approved, false = rejected
  entity_id: string; // ID of the procedure, visit, or invoice being approved
  entity_type: 'procedure' | 'visit' | 'invoice';
  amount?: number; // For discount approvals
  reason: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Relations
  requester?: {
    id: string;
    name: string;
    role: string;
  };
  approver?: {
    id: string;
    name: string;
  };
}

interface ApprovalsState {
  approvals: Approval[];
  pendingApprovals: Approval[];
  loading: boolean;
  
  // Actions
  fetchApprovals: (filters?: { status?: 'pending' | 'approved' | 'rejected'; type?: string }) => Promise<void>;
  fetchPendingApprovals: () => Promise<void>;
  requestApproval: (approval: Omit<Approval, 'id' | 'approved' | 'approved_by' | 'created_at' | 'updated_at'>) => Promise<{ success: boolean; error?: string }>;
  approveRequest: (id: string, notes?: string, approverId?: string) => Promise<{ success: boolean; error?: string }>;
  rejectRequest: (id: string, notes?: string, approverId?: string) => Promise<{ success: boolean; error?: string }>;
  getApprovalHistory: (entityId: string, entityType: string) => Approval[];
}

export const useApprovalsStore = create<ApprovalsState>()(
  devtools(
    (set, get) => ({
      approvals: [],
      pendingApprovals: [],
      loading: false,

      fetchApprovals: async (filters) => {
        try {
          set({ loading: true });

          // Query approvals table via Supabase
          let query = supabase.from('approvals').select(`*, requester:requested_by(id, name, role), approver:approver_id(id, name)`).order('created_at', { ascending: false }).limit(filters?.limit || 50);

          if (filters?.status) query = query.eq('status', filters.status);
          if (filters?.type) query = query.eq('type', filters.type);
          if (filters?.branch_id) query = query.eq('branch_id', filters.branch_id);

          const { data, error } = await query;
          if (error) throw error;

          set({ approvals: data || [], loading: false });
        } catch (error) {
          set({ loading: false });
          console.error('Error fetching approvals:', error);
        }
      },

      fetchPendingApprovals: async () => {
        try {
          const { approvals } = get();
          await get().fetchApprovals({ status: 'pending' });
          
          set((state) => ({
            pendingApprovals: state.approvals.filter((approval) => approval.approved === null),
          }));
        } catch (error) {
          console.error('Error fetching pending approvals:', error);
        }
      },

      requestApproval: async (approvalData) => {
        try {
          set({ loading: true });

          // Use Supabase Edge Function to create an approval (ensures audit & notifications)
          const res = await invokeFunction('approvals', { body: { action: 'create', payload: approvalData } });
          if (res?.error) {
            throw res.error;
          }

          const approval = res?.data?.approval || res?.approval || res?.data;

          set((state) => ({
            approvals: [...state.approvals, approval],
            pendingApprovals: [...state.pendingApprovals, approval],
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message || String(error) };
        }
      },

      approveRequest: async (id, notes, approverId) => {
        try {
          set({ loading: true });

          // Call Edge Function to apply approval atomically
          const res = await invokeFunction('approvals', { body: { action: 'approve', id, approver_id: approverId || 'current_user_id', notes } });
          if (res?.error) throw res.error;

          // Refresh approvals list and pending approvals
          await get().fetchApprovals();
          await get().fetchPendingApprovals();

          set({ loading: false });
          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      rejectRequest: async (id, notes, approverId) => {
        try {
          set({ loading: true });

          const res = await invokeFunction('approvals', { body: { action: 'reject', id, approver_id: approverId || 'current_user_id', notes } });
          if (res?.error) throw res.error;

          await get().fetchApprovals();
          await get().fetchPendingApprovals();

          set({ loading: false });
          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      getApprovalHistory: (entityId, entityType) => {
        const { approvals } = get();
        return approvals.filter(
          (approval) => approval.entity_id === entityId && approval.entity_type === entityType
        );
      },
    }),
    {
      name: 'approvals-store',
    }
  )
);