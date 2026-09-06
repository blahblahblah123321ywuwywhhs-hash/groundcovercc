import type { ArtistFollow } from "@/lib/follows/types";
import { getSupabaseAdmin } from "@/lib/supabase/server";

interface FollowRow {
  id: string;
  follower_user_id: string;
  artist_user_id: string;
  created_at: string;
}

function rowToFollow(row: FollowRow): ArtistFollow {
  return {
    followerUserId: row.follower_user_id,
    artistUserId: row.artist_user_id,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export async function supabaseGetAllFollows(): Promise<ArtistFollow[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as FollowRow[]).map(rowToFollow);
}

export async function supabaseImportFollows(follows: ArtistFollow[]): Promise<void> {
  if (follows.length === 0) return;
  const supabase = getSupabaseAdmin();
  const rows = follows.map((follow) => ({
    follower_user_id: follow.followerUserId,
    artist_user_id: follow.artistUserId,
    created_at: new Date(follow.createdAt).toISOString(),
  }));
  const { error } = await supabase.from("follows").upsert(rows, {
    onConflict: "follower_user_id,artist_user_id",
    ignoreDuplicates: true,
  });
  if (error) throw new Error(error.message);
}

export async function supabaseFollowArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<ArtistFollow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .upsert(
      {
        follower_user_id: followerUserId,
        artist_user_id: artistUserId,
      },
      { onConflict: "follower_user_id,artist_user_id" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return rowToFollow(data as FollowRow);
}

export async function supabaseUnfollowArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { error, count } = await supabase
    .from("follows")
    .delete({ count: "exact" })
    .eq("follower_user_id", followerUserId)
    .eq("artist_user_id", artistUserId);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

export async function supabaseGetFollowingArtistIds(followerUserId: string): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("artist_user_id")
    .eq("follower_user_id", followerUserId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.artist_user_id as string);
}

export async function supabaseIsFollowingArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_user_id", followerUserId)
    .eq("artist_user_id", artistUserId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function supabaseGetFollowerCount(artistUserId: string): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("artist_user_id", artistUserId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function supabaseGetFollowingCount(followerUserId: string): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_user_id", followerUserId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function supabaseListFollowersForArtist(
  artistUserId: string,
  limit = 50,
): Promise<ArtistFollow[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("*")
    .eq("artist_user_id", artistUserId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as FollowRow[]).map(rowToFollow);
}

export async function supabaseListFollowingForUser(
  followerUserId: string,
  limit = 100,
): Promise<ArtistFollow[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("*")
    .eq("follower_user_id", followerUserId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as FollowRow[]).map(rowToFollow);
}

export async function supabaseListRecentFollowersForArtist(
  artistUserId: string,
  sinceMs: number,
  limit = 20,
): Promise<ArtistFollow[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("follows")
    .select("*")
    .eq("artist_user_id", artistUserId)
    .gte("created_at", new Date(sinceMs).toISOString())
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as FollowRow[]).map(rowToFollow);
}
