import { normalizeRegisteredLaunch } from "@/lib/launch/normalize";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { supabaseGetInternalUserId } from "@/lib/supabase/users-store";

interface LaunchRow {
  id: string;
  owner_user_id: string | null;
  owner_auth_user_id: string | null;
  mint: string;
  pool_address: string;
  symbol: string;
  name: string;
  payload: RegisteredLaunch | null;
  created_at: string;
}

function rowToLaunch(row: LaunchRow): RegisteredLaunch {
  const payload = row.payload ?? ({} as RegisteredLaunch);
  return normalizeRegisteredLaunch({
    ...payload,
    id: payload.id ?? row.id,
    mint: row.mint,
    poolAddress: row.pool_address || payload.poolAddress,
    ownerUserId: row.owner_auth_user_id ?? payload.ownerUserId,
    config: {
      ...payload.config,
      symbol: row.symbol || payload.config?.symbol || "",
      name: row.name || payload.config?.name || "",
    },
  });
}

function launchToRow(
  launch: RegisteredLaunch,
  ownerUserId: string | null,
): Omit<LaunchRow, "id" | "created_at"> {
  return {
    owner_user_id: ownerUserId,
    owner_auth_user_id: launch.ownerUserId,
    mint: launch.mint,
    pool_address: launch.poolAddress ?? "",
    symbol: launch.config.symbol,
    name: launch.config.name,
    payload: launch,
  };
}

export async function supabaseGetAllLaunches(): Promise<RegisteredLaunch[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("launches").select("*").order("created_at", {
    ascending: false,
  });
  if (error) throw new Error(error.message);
  return (data as LaunchRow[]).map(rowToLaunch);
}

export async function supabaseGetLaunchByMint(mint: string): Promise<RegisteredLaunch | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("launches")
    .select("*")
    .eq("mint", mint)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToLaunch(data as LaunchRow) : null;
}

export async function supabaseGetLaunchesByOwner(ownerUserId: string): Promise<RegisteredLaunch[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("launches")
    .select("*")
    .eq("owner_auth_user_id", ownerUserId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as LaunchRow[]).map(rowToLaunch);
}

export async function supabaseRegisterLaunch(launch: RegisteredLaunch): Promise<RegisteredLaunch> {
  const supabase = getSupabaseAdmin();
  const ownerInternalId = await supabaseGetInternalUserId(launch.ownerUserId);
  const row = launchToRow(launch, ownerInternalId);

  const { data, error } = await supabase
    .from("launches")
    .upsert(row, { onConflict: "mint" })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return rowToLaunch(data as LaunchRow);
}

export async function supabaseUpdateLaunch(
  mint: string,
  patch: Partial<RegisteredLaunch>,
): Promise<RegisteredLaunch | null> {
  const existing = await supabaseGetLaunchByMint(mint);
  if (!existing) return null;
  const merged = normalizeRegisteredLaunch({ ...existing, ...patch, mint: existing.mint });
  return supabaseRegisterLaunch(merged);
}

export async function supabaseLaunchCount(): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("launches")
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function supabaseImportLaunches(launches: RegisteredLaunch[]): Promise<void> {
  if (launches.length === 0) return;
  for (const launch of launches) {
    await supabaseRegisterLaunch(launch);
  }
}
