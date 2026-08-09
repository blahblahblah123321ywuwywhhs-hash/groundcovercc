import { z } from "zod";
import {
  profileInstagramSchema,
  profileSoundcloudSchema,
  profileSpotifySchema,
  resolvePublicSpotifyUrl,
} from "@/lib/profile/social-links";

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isDataImage(value: string): boolean {
  return value.startsWith("data:image/") && value.includes("base64,");
}

export const profileImageSchema = z
  .string()
  .max(500_000)
  .refine((value) => isHttpUrl(value) || isDataImage(value), "Invalid image.")
  .nullable()
  .optional();

export const profileBannerSchema = z
  .string()
  .max(700_000)
  .refine((value) => isHttpUrl(value) || isDataImage(value), "Invalid banner.")
  .nullable()
  .optional();

export function isTwitterUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    return host === "twitter.com" || host === "x.com";
  } catch {
    return false;
  }
}

export function normalizeTwitter(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!isTwitterUrl(trimmed)) return null;
    return trimmed.replace(/\/+$/, "");
  }

  const handle = trimmed.replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
  return `@${handle}`;
}

export const profileTwitterSchema = z
  .string()
  .trim()
  .max(80)
  .nullable()
  .optional()
  .refine(
    (value) => value == null || value === "" || normalizeTwitter(value) !== null,
    "Invalid Twitter/X handle or URL.",
  )
  .transform((value) => {
    if (value == null || value === "") return null;
    return normalizeTwitter(value);
  });

export const profilePatchSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  name: z.string().trim().min(1).max(48).nullable().optional(),
  bio: z.string().trim().max(160).nullable().optional(),
  image: profileImageSchema,
  banner: profileBannerSchema,
  twitter: profileTwitterSchema,
  instagram: profileInstagramSchema,
  soundcloud: profileSoundcloudSchema,
  spotify: profileSpotifySchema,
});

export type ProfilePatchInput = z.infer<typeof profilePatchSchema>;

export function serializeProfileUser(user: {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  image: string | null;
  bio?: string | null;
  banner?: string | null;
  twitter?: string | null;
  instagram?: string | null;
  soundcloud?: string | null;
  spotify?: string | null;
  spotifyArtistUrl?: string | null;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    username: user.username,
    image: user.image,
    bio: user.bio ?? null,
    banner: user.banner ?? null,
    twitter: user.twitter ?? null,
    instagram: user.instagram ?? null,
    soundcloud: user.soundcloud ?? null,
    spotify: resolvePublicSpotifyUrl(user),
  };
}
