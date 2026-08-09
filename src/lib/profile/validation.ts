import { z } from "zod";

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
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    username: user.username,
    image: user.image,
    bio: user.bio ?? null,
    banner: user.banner ?? null,
  };
}
