import type { UserMode } from "@/lib/auth/types";

export async function requestModeChange(mode: UserMode): Promise<void> {
  const response = await fetch("/api/users/mode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  });

  const json = (await response.json()) as { error?: string };
  if (!response.ok) {
    throw new Error(json.error ?? "Could not switch mode.");
  }
}
