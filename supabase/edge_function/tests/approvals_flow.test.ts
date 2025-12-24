import { assertEquals, assertExists } from "../deps.ts";
import { createClient } from "npm:@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

Deno.test("Approvals flow - create + apply (skipped if env missing)", async () => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('Supabase env not provided — skipping integration test');
    return;
  }

  const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Create a patient and a dummy procedure to point approval at
  const patientRes = await client.from('patients').insert([{ full_name: 'Test Patient', phone: '+000', gender: 'male', birthdate: '1990-01-01' }]).select().single();
  assertEquals(!!patientRes.error, false);
  const patient = patientRes.data;

  const visitRes = await client.from('visits').insert([{ patient_id: patient.id, doctor_id: null, visit_type: 'consultation', status: 'scheduled', branch_id: null, scheduled_date: new Date().toISOString() }]).select().single();
  assertEquals(!!visitRes.error, false);
  const visit = visitRes.data;

  const procRes = await client.from('procedures').insert([{ visit_id: visit.id, procedure_type: 'test_proc', price: 100, discount: 0, is_free: false, status: 'pending', requires_approval: true }]).select().single();
  assertEquals(!!procRes.error, false);
  const procedure = procRes.data;

  // Create approval for procedure
  const approvalRes = await client.from('approvals').insert([{ type: 'discount', entity_type: 'procedure', entity_id: procedure.id, requested_by: client.auth.admin.user?.id ?? null, amount: 20, reason: 'test discount' }]).select().single();
  assertEquals(!!approvalRes.error, false);
  const approval = approvalRes.data;
  assertExists(approval.id);

  // Apply approval via RPC (fn_apply_approval)
  const rpc = await client.rpc('fn_apply_approval', { p_approval_id: approval.id, p_approver_id: client.auth.admin.user?.id ?? null, p_action: 'approve' });
  // RPC may return error in rpc.error
  assertEquals(!!(rpc as any).error, false);
});