import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/config";

export { isSupabaseConfigured };

let usersImported = false;
let launchesImported = false;
let followsImported = false;

export function shouldUseSupabase(): boolean {
  return isSupabaseConfigured();
}

export async function ensureUsersImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || usersImported) return;
  try {
    await importFn();
  } catch (error) {
    console.error("[supabase] users import failed:", error);
  } finally {
    usersImported = true;
  }
}

export async function ensureLaunchesImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || launchesImported) return;
  try {
    await importFn();
  } catch (error) {
    console.error("[supabase] launches import failed:", error);
  } finally {
    launchesImported = true;
  }
}

export async function ensureFollowsImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || followsImported) return;
  try {
    await importFn();
  } catch (error) {
    console.error("[supabase] follows import failed:", error);
  } finally {
    followsImported = true;
  }
}
