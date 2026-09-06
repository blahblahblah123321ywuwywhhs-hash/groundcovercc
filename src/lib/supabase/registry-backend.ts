import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/config";

export { isSupabaseConfigured };

let usersImported = false;
let launchesImported = false;

export function shouldUseSupabase(): boolean {
  return isSupabaseConfigured();
}

export async function ensureUsersImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || usersImported) return;
  try {
    await importFn();
    usersImported = true;
  } catch (error) {
    console.error("[supabase] users import failed:", error);
    throw error;
  }
}

export async function ensureLaunchesImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || launchesImported) return;
  try {
    await importFn();
    launchesImported = true;
  } catch (error) {
    console.error("[supabase] launches import failed:", error);
    throw error;
  }
}
