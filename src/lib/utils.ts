import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function percentColor(value: number): string {
  if (value > 0) return "text-emerald-400";
  if (value < 0) return "text-rose-400";
  return "text-zinc-400";
}

export function pnlColor(value: number): string {
  if (value > 0) return "!text-emerald-400";
  if (value < 0) return "!text-rose-400";
  return "text-zinc-400";
}
