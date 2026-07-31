export type UserMode = "user" | "dev";

export const USER_MODES: UserMode[] = ["user", "dev"];

export function isUserMode(value: unknown): value is UserMode {
  return value === "user" || value === "dev";
}
