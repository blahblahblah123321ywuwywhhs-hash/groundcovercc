import { z } from "zod";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email-normalize";

export const emailStartSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .refine((value) => isValidEmail(normalizeEmail(value)), "Enter a valid email address.")
    .transform((value) => normalizeEmail(value)),
});

export const emailVerifyCodeSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .transform((value) => normalizeEmail(value)),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export const emailRegisterSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .transform((value) => normalizeEmail(value)),
    setupToken: z.string().trim().min(16).max(128),
    password: z.string().min(8).max(128),
    passwordConfirm: z.string().min(8).max(128),
  })
  .refine((value) => value.password === value.passwordConfirm, {
    message: "Passwords do not match.",
    path: ["passwordConfirm"],
  });

export const emailLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .transform((value) => normalizeEmail(value)),
  password: z.string().min(1).max(128),
});
