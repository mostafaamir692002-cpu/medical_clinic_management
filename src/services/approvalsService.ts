import { supabase } from '@/lib/supabaseClient';

export interface Approval {
    id: string;
    type: string; // 'discount' | 'free_session' | 'void_invoice'
    entity_type: string; // 'procedure' | 'visit' | 'invoice'
    entity_id: string;
    requested_by: string;
    approver_id: string | null;
    branch_id: string | null;
    status: 'pending' | 'approved' | 'rejected';
    amount: number | null;
    discount_pct: number | null;
    reason: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;

    // Joins
    requester?: { full_name: string };
    approver?: { full_name: string };
}

export const approvalsService = {
    async getPending(branchId?: string) {
        let q = supabase
            .from('approvals')
            .select('*, requester:requested_by(full_name)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (branchId) {
            q = q.eq('branch_id', branchId);
        }

        const { data, error } = await q;
        if (error) throw error;
        return data as Approval[];
    },

    async getAll(status?: string) {
        let q = supabase
            .from('approvals')
            .select('*, requester:requested_by(full_name), approver:approver_id(full_name)')
            .order('created_at', { ascending: false })
            .limit(100);

        if (status) {
            q = q.eq('status', status);
        }

        const { data, error } = await q;
        if (error) throw error;
        return data as Approval[];
    },

    async createApprovalRequest(request: Partial<Approval>) {
        const { data, error } = await supabase
            .from('approvals')
            .insert([request])
            .select()
            .single();

        if (error) throw error;
        return data as Approval;
    },

    /**
     * Approve or Reject using the database function for atomic operations.
     */
    async applyApproval(approvalId: string, approverId: string, action: 'approve' | 'reject', notes?: string) {
        const { data, error } = await supabase.rpc('fn_apply_approval', {
            p_approval_id: approvalId,
            p_approver_id: approverId,
            p_action: action,
            p_notes: notes || null,
        });

        if (error) throw error;
        return data;
    }
};
