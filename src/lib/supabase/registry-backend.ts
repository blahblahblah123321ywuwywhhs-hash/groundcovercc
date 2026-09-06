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
  usersImported = true;
  await importFn();
}

export async function ensureLaunchesImportedFromFiles(
  importFn: () => Promise<void>,
): Promise<void> {
  if (!shouldUseSupabase() || launchesImported) return;
  launchesImported = true;
  await importFn();
}
