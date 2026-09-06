import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseAdmin } from "@/lib/supabase/server";

let usersSchemaReady = false;
let launchesSchemaReady = false;

const MIGRATION_HINT =
  "Run supabase/migrations/002_jsonb_storage.sql in the Supabase SQL editor.";

export async function isUsersSchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  if (usersSchemaReady) return true;

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("users").select("profile").limit(1);
    if (error) {
      console.error(`[supabase] users schema check failed: ${error.message}. ${MIGRATION_HINT}`);
      return false;
    }
    usersSchemaReady = true;
    return true;
  } catch (error) {
    console.error(`[supabase] users schema check failed:`, error, MIGRATION_HINT);
    return false;
  }
}

export async function isLaunchesSchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  if (launchesSchemaReady) return true;

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("launches").select("payload").limit(1);
    if (error) {
      console.error(`[supabase] launches schema check failed: ${error.message}. ${MIGRATION_HINT}`);
      return false;
    }
    launchesSchemaReady = true;
    return true;
  } catch (error) {
    console.error(`[supabase] launches schema check failed:`, error, MIGRATION_HINT);
    return false;
  }
}
