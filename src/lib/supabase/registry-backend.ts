import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/config";

export { isSupabaseConfigured };

let usersImported = false;
let launchesImported = false;
let supabaseDisabled = false;

export function shouldUseSupabase(): boolean {
  return isSupabaseConfigured() && !supabaseDisabled;
}

export function disableSupabaseRegistry(reason: unknown): void {
  if (supabaseDisabled) return;
  supabaseDisabled = true;
  console.error(
    "[registry] Supabase registry unavailable — falling back to JSON files for this process.",
    reason,
  );
}

export async function runWithSupabase<T>(
  operation: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  if (!shouldUseSupabase()) return fallback();
  try {
    return await operation();
  } catch (error) {
    disableSupabaseRegistry(error);
    return fallback();
  }
}

export async function ensureUsersImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || usersImported) return;
  try {
    await importFn();
    usersImported = true;
  } catch (error) {
    disableSupabaseRegistry(error);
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
    disableSupabaseRegistry(error);
  }
}
