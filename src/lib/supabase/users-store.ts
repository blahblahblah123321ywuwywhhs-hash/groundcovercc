import type { PlatformUser, RapDevStatus } from "@/lib/users/types";
import { normalizeEmail } from "@/lib/auth/email-normalize";
import { getSupabaseAdmin } from "@/lib/supabase/server";

interface UserRow {
  id: string;
  auth_user_id: string;
  email: string;
  username: string | null;
  rap_dev_status: string | null;
  profile: PlatformUser | null;
  created_at: string;
  updated_at: string;
}

function rowToUser(row: UserRow): PlatformUser {
  const profile = (row.profile ?? {}) as PlatformUser;
  return {
    ...profile,
    id: row.auth_user_id,
    email: row.email,
    username: row.username ?? profile.username ?? null,
    rapDevStatus: (row.rap_dev_status ?? profile.rapDevStatus ?? "none") as RapDevStatus,
    createdAt: profile.createdAt ?? new Date(row.created_at).getTime(),
    updatedAt: profile.updatedAt ?? new Date(row.updated_at).getTime(),
  };
}

function userToRow(user: PlatformUser): Omit<UserRow, "id" | "created_at" | "updated_at"> {
  return {
    auth_user_id: user.id,
    email: normalizeEmail(user.email),
    username: user.username,
    rap_dev_status: user.rapDevStatus,
    profile: user,
  };
}

export async function supabaseGetAllUsers(): Promise<PlatformUser[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("users").select("*").order("created_at", {
    ascending: false,
  });
  if (error) throw new Error(error.message);
  return (data as UserRow[]).map(rowToUser);
}

export async function supabaseGetUserById(userId: string): Promise<PlatformUser | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("auth_user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToUser(data as UserRow) : null;
}

export async function supabaseGetUserByEmail(email: string): Promise<PlatformUser | null> {
  const normalized = normalizeEmail(email);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", normalized)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToUser(data as UserRow) : null;
}

export async function supabaseGetUserByUsername(username: string): Promise<PlatformUser | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("users").select("*").not("username", "is", null);
  if (error) throw new Error(error.message);
  const match = (data as UserRow[]).find(
    (row) => row.username?.trim().toLowerCase() === normalized,
  );
  return match ? rowToUser(match) : null;
}

export async function supabaseUpsertUser(user: PlatformUser): Promise<PlatformUser> {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = normalizeEmail(user.email);
  const existingByEmail = await supabaseGetUserByEmail(normalizedEmail);
  if (existingByEmail && existingByEmail.id !== user.id) {
    return supabaseRekeyUser(existingByEmail.id, user);
  }

  const row = userToRow(user);
  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        ...row,
        created_at: new Date(user.createdAt).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "auth_user_id" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return rowToUser(data as UserRow);
}

export async function supabaseRekeyUser(
  previousAuthUserId: string,
  user: PlatformUser,
): Promise<PlatformUser> {
  const supabase = getSupabaseAdmin();
  const row = userToRow(user);
  const { data, error } = await supabase
    .from("users")
    .update({
      auth_user_id: user.id,
      email: row.email,
      username: row.username,
      rap_dev_status: row.rap_dev_status,
      profile: row.profile,
      updated_at: new Date().toISOString(),
    })
    .eq("auth_user_id", previousAuthUserId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return rowToUser(data as UserRow);
}

export async function supabaseGetInternalUserId(authUserId: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id ?? null;
}

export async function supabaseUserCount(): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function supabaseDeleteUser(authUserId: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("users").delete().eq("auth_user_id", authUserId);
  if (error) throw new Error(error.message);
}

export async function supabaseImportUsers(users: PlatformUser[]): Promise<void> {
  if (users.length === 0) return;

  const deduped = new Map<string, PlatformUser>();
  for (const user of users) {
    const key = normalizeEmail(user.email);
    const existing = deduped.get(key);
    if (!existing || (user.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      deduped.set(key, user);
    }
  }

  const supabase = getSupabaseAdmin();
  const rows = [...deduped.values()].map((user) => ({
    ...userToRow(user),
    updated_at: new Date(user.updatedAt).toISOString(),
    created_at: new Date(user.createdAt).toISOString(),
  }));
  const { error } = await supabase.from("users").upsert(rows, { onConflict: "auth_user_id" });
  if (error) throw new Error(error.message);
}
