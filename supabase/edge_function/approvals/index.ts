// Use the npm specifier so Deno can resolve the supabase client in this environment
import { createClient } from "npm:@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || Deno.env.get('VITE_SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('Supabase service env vars are not set. Edge function may fail without proper env values.');
}

const supabase = createClient(SUPABASE_URL ?? '', SUPABASE_SERVICE_ROLE_KEY ?? '');

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
    },
  });
}

export default async (req: Request) => {
  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const status = url.searchParams.get('status');
      const type = url.searchParams.get('type');
      const limit = Number(url.searchParams.get('limit') || '50');

      let query = supabase.from('approvals').select('*').order('created_at', { ascending: false }).limit(limit);
      if (status) query = query.eq('status', status);
      if (type) query = query.eq('type', type);

      const { data, error } = await query;
      if (error) return jsonResponse(500, { error: error.message });
      return jsonResponse(200, { data });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body) return jsonResponse(400, { error: 'Invalid JSON body' });

      const action = body.action || 'create';
      if (action === 'create') {
        const payload = body.payload;
        if (!payload || !payload.type || !payload.entity_type || !payload.entity_id || !payload.requested_by) {
          return jsonResponse(422, { error: 'Missing required fields (type, entity_type, entity_id, requested_by)' });
        }

        // Attempt to resolve branch_id from entity context
        let branchId = null;
        try {
          if (payload.entity_type === 'procedure') {
            const proc = await supabase.from('procedures').select('visit_id').eq('id', payload.entity_id).single();
            if (proc.data?.visit_id) {
              const visit = await supabase.from('visits').select('branch_id').eq('id', proc.data.visit_id).single();
              branchId = visit.data?.branch_id ?? null;
            }
          } else if (payload.entity_type === 'visit') {
            const visit = await supabase.from('visits').select('branch_id').eq('id', payload.entity_id).single();
            branchId = visit.data?.branch_id ?? null;
          } else if (payload.entity_type === 'invoice') {
            const inv = await supabase.from('invoices').select('visit_id').eq('id', payload.entity_id).single();
            if (inv.data?.visit_id) {
              const visit = await supabase.from('visits').select('branch_id').eq('id', inv.data.visit_id).single();
              branchId = visit.data?.branch_id ?? null;
            }
          }
        } catch (err) {
          console.warn('Failed to resolve branch id for approval creation', err);
        }

        // Insert approval (server-side ensures audit + notification will be triggered)
        const { data: inserted, error: insertErr } = await supabase.from('approvals').insert([
          {
            type: payload.type,
            entity_type: payload.entity_type,
            entity_id: payload.entity_id,
            requested_by: payload.requested_by,
            branch_id: branchId,
            amount: payload.amount ?? null,
            discount_pct: payload.discount_pct ?? null,
            reason: payload.reason ?? null,
            notes: payload.notes ?? null,
            status: 'pending',
          },
        ]).select().single();

        if (insertErr) {
          return jsonResponse(500, { error: insertErr.message });
        }

        // Write audit entry for creation
        await supabase.from('audit_logs').insert([
          {
            entity_type: 'approval',
            entity_id: inserted.id,
            action: 'created',
            actor_id: payload.requested_by,
            before: null,
            after: inserted,
          },
        ]);

        // Notify approvers per routing rules: find branch managers for branchId, or global admins
        try {
          let recipients = [];
          if (branchId) {
            const { data: managers } = await supabase.from('users').select('id').eq('role', 'branch_manager').eq('branch_id', branchId);
            recipients = managers?.map((m: any) => m.id) || [];
          }
          if (recipients.length === 0) {
            // fallback to admins
            const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
            recipients = admins?.map((a: any) => a.id) || [];
          }

          for (const uid of recipients) {
            await supabase.from('notifications').insert([{ user_id: uid, type: 'approval_requested', payload: { approval_id: inserted.id } }]);

            // Fire off notification worker for immediate delivery (best-effort)
            try {
              await fetch(Deno.env.get('EDGE_FUNCTION_BASE_URL') + '/notifications/send', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ user_id: uid, type: 'approval_requested', payload: { approval_id: inserted.id } }),
              });
            } catch (err) {
              console.warn('Failed to call notifications worker:', err);
            }
          }
        } catch (err) {
          console.warn('Failed to notify approvers:', err);
        }

        // Respond with created approval
        return jsonResponse(201, { approval: inserted });
      }

      if (action === 'approve' || action === 'reject') {
        const approvalId = body.id;
        const approverId = body.approver_id;
        const notes = body.notes ?? null;
        if (!approvalId || !approverId) return jsonResponse(422, { error: 'id and approver_id required' });

        // Call stored proc fn_apply_approval for atomicity (expects to exist in DB)
        const { data: rpcData, error: rpcErr } = await supabase.rpc('fn_apply_approval', {
          p_approval_id: approvalId,
          p_approver_id: approverId,
          p_action: action,
          p_notes: notes,
        });

        if (rpcErr) {
          return jsonResponse(400, { error: rpcErr.message });
        }

        // Fetch updated approval to notify requester
        const { data: updatedApproval } = await supabase.from('approvals').select('*').eq('id', approvalId).single();
        if (updatedApproval) {
          // Notify requester about result
          await supabase.from('notifications').insert([
            {
              user_id: updatedApproval.requested_by,
              type: (action === 'approve') ? 'approval_approved' : 'approval_rejected',
              payload: {
                approval_id: updatedApproval.id,
                status: updatedApproval.status,
              },
            },
          ]);
        }

        return jsonResponse(200, { result: rpcData });
      }

      return jsonResponse(400, { error: 'Unknown action' });
    }

    return jsonResponse(405, { error: 'Method not allowed' });
  } catch (err: any) {
    console.error('Edge function error:', err);
    return jsonResponse(500, { error: err.message });
  }
};
