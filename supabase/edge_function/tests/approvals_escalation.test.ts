import { assertThrowsAsync, assertEquals } from "../deps.ts";
import { createClient } from "npm:@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

Deno.test("Branch manager cannot approve above threshold (skipped if env missing)", async () => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('Supabase env not provided — skipping integration test');
    return;
  }

  const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Create branch with low threshold
  const branchRes = await client.from('branches').insert([{ name: 'Test Branch', approval_threshold_amount: 50 }]).select().single();
  const branch = branchRes.data;

  // Create branch_manager user
  const bmRes = await client.from('users').insert([{ name: 'BM', role: 'branch_manager', branch_id: branch.id, username: 'bm' + Date.now() }]).select().single();
  const bm = bmRes.data;

  // Create admin user
  const adminRes = await client.from('users').insert([{ name: 'Admin', role: 'admin', username: 'admin' + Date.now() }]).select().single();
  const admin = adminRes.data;

  // Create a visit and procedure under branch
  const patientRes = await client.from('patients').insert([{ full_name: 'Test Patient', phone: '+000', gender: 'male', birthdate: '1990-01-01' }]).select().single();
  const visitRes = await client.from('visits').insert([{ patient_id: patientRes.data.id, doctor_id: null, visit_type: 'consultation', status: 'scheduled', branch_id: branch.id, scheduled_date: new Date().toISOString() }]).select().single();
  const procRes = await client.from('procedures').insert([{ visit_id: visitRes.data.id, procedure_type: 'test_proc', price: 100, discount: 0, is_free: false, status: 'pending', requires_approval: true }]).select().single();

  // Create approval for amount 100 (above threshold)
  const approvalRes = await client.from('approvals').insert([{ type: 'discount', entity_type: 'procedure', entity_id: procRes.data.id, requested_by: admin.id, amount: 100, branch_id: branch.id }]).select().single();
  const approval = approvalRes.data;

  // Attempt to approve as branch_manager (should raise)
  const rpc1 = await client.rpc('fn_apply_approval', { p_approval_id: approval.id, p_approver_id: bm.id, p_action: 'approve' });
  // Expect an error in rpc1 (Postgres will return error)
  if ((rpc1 as any).error) {
    // success: it rejected
    console.log('Expected rejection:', (rpc1 as any).error.message);
  } else {
    throw new Error('Branch manager mistakenly approved above threshold');
  }

  // Approve as admin (should succeed)
  const rpc2 = await client.rpc('fn_apply_approval', { p_approval_id: approval.id, p_approver_id: admin.id, p_action: 'approve' });
  if ((rpc2 as any).error) {
    throw new Error('Admin approval failed: ' + JSON.stringify((rpc2 as any).error));
  }

  // Verify procedure discount applied
  const procAfter = await client.from('procedures').select('*').eq('id', procRes.data.id).single();
  assertEquals(procAfter.data.discount, 100);
});