import "server-only";

import { getSupabaseServiceRoleKey as getKeyFromConfig, getSupabaseUrl as getUrlFromConfig } from "@/lib/supabase/config";

/**
 * Server-only secrets. Never import this module from client components.
 */
export function getServerRpcUrl(): string | undefined {
  return process.env.RPC_URL?.trim() || undefined;
}

export function getInsightXApiKey(): string | undefined {
  return process.env.INSIGHTX_API_KEY?.trim() || undefined;
}

export function getStagingAccessPassword(): string | undefined {
  return process.env.STAGING_ACCESS_PASSWORD?.trim() || undefined;
}

export function getSupabaseUrl(): string | undefined {
  return getUrlFromConfig();
}

export function getSupabaseServiceRoleKey(): string | undefined {
  return getKeyFromConfig();
}
