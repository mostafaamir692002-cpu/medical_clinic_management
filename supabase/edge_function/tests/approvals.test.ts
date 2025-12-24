import { assertEquals } from "../deps.ts";
import { createClient } from "npm:@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');

Deno.test("Supabase client available (skipped if env missing)", async () => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Supabase env not provided — skipping integration test');
    return;
  }
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await client.from('approvals').select('*').limit(1);
  // At least this runs without throwing and returns either data or empty
  assertEquals(!!error, false);
});
