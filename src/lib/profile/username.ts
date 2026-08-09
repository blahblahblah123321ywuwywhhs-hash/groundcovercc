const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "edit",
  "login",
  "profile",
  "settings",
  "trade",
  "launch",
  "premiere",
  "announcements",
  "select-mode",
]);

export type UsernameStatus = "available" | "yours" | "claimed" | "invalid" | "reserved";

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function isValidUsernameFormat(username: string): boolean {
  return /^[a-zA-Z0-9_]{2,24}$/.test(username.trim());
}

export function checkUsernameClaim(input: {
  username: string;
  currentUserId?: string;
  ownerUserId?: string | null;
}): { status: UsernameStatus; message: string } {
  const normalized = normalizeUsername(input.username);

  if (!normalized || !isValidUsernameFormat(normalized)) {
    return {
      status: "invalid",
      message: "Use 2–24 letters, numbers, or underscores.",
    };
  }

  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      status: "reserved",
      message: "That username is reserved.",
    };
  }

  if (input.ownerUserId) {
    if (input.ownerUserId === input.currentUserId) {
      return {
        status: "yours",
        message: "This is your username.",
      };
    }
    return {
      status: "claimed",
      message: "Username already claimed.",
    };
  }

  return {
    status: "available",
    message: "Available — save to claim it.",
  };
}
