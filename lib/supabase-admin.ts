/**
 * SERVER-ONLY Supabase admin client.
 *
 * Uses the Supabase service-role key, which bypasses Row Level Security
 * entirely. This file must NEVER be imported into a Client Component,
 * anything marked 'use client', or any module that ends up in the
 * browser bundle. Only import it from server-side code: Route Handlers,
 * Server Components, or Server Actions.
 */

import { createClient } from '@supabase/supabase-js';

if (typeof window !== 'undefined') {
  throw new Error(
    'lib/supabase-admin.ts was imported in a browser context. This file uses the Supabase service-role key and must only run on the server.'
  );
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    'Missing Supabase admin environment variables. Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server-only — no NEXT_PUBLIC_ prefix) in your .env.local file.'
  );
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});