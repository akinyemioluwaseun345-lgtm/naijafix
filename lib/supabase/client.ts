import { createBrowserClient } from "@supabase/ssr";
import { assertSupabaseEnvironment, supabaseAnonKey, supabaseUrl } from "./env";

export function createSupabaseBrowserClient() {
  assertSupabaseEnvironment();
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!);
}