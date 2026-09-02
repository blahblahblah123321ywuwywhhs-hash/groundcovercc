import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { isAdminEmail, canAccessRapDev } from "@/lib/users/admin";
import { getUserById } from "@/lib/users/registry";
import type { UserMode } from "@/lib/auth/types";
import { isUserMode } from "@/lib/auth/types";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;

function getClientKey(request: NextRequest, userId?: string): string {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ?? "unknown";
  return `ip:${ip}`;
}

export function rateLimit(
  request: NextRequest,
  userId?: string,
  limit = MAX_REQUESTS,
): NextResponse | null {
  const key = getClientKey(request, userId);
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now >= entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }

  if (entry.count >= limit) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((entry.resetAt - now) / 1000)),
        },
      },
    );
  }

  entry.count += 1;
  return null;
}

export interface AuthenticatedRequest {
  userId: string;
  mode: UserMode | null;
}

export async function requireAuth(): Promise<
  { ok: true; session: AuthenticatedRequest } | { ok: false; response: NextResponse }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    ok: true,
    session: {
      userId: session.user.id,
      mode: isUserMode(session.user.mode) ? session.user.mode : null,
    },
  };
}

export async function requireDevMode(): Promise<
  { ok: true; session: AuthenticatedRequest & { mode: "dev" } } | { ok: false; response: NextResponse }
> {
  const result = await requireAuth();
  if (!result.ok) return result;

  if (result.session.mode !== "dev") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Dev mode required" }, { status: 403 }),
    };
  }

  const session = await auth();
  const user = await getUserById(result.session.userId);
  if (!canAccessRapDev(session?.user?.email ?? user?.email, user?.rapDevStatus)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Rap Dev not approved" }, { status: 403 }),
    };
  }

  return { ok: true, session: { ...result.session, mode: "dev" } };
}

export async function requireProducerDevMode(): Promise<
  { ok: true; session: AuthenticatedRequest & { mode: "dev" } } | { ok: false; response: NextResponse }
> {
  const devResult = await requireDevMode();
  if (!devResult.ok) return devResult;

  const session = await auth();
  const user = await getUserById(devResult.session.userId);
  const isAdmin = isAdminEmail(session?.user?.email ?? user?.email);

  if (!isAdmin && user?.creatorRole !== "producer") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Producer verification required to upload beat drops." },
        { status: 403 },
      ),
    };
  }

  return devResult;
}

export async function requireAdmin(): Promise<
  | { ok: true; session: AuthenticatedRequest; email: string }
  | { ok: false; response: NextResponse }
> {
  const result = await requireAuth();
  if (!result.ok) return result;

  const session = await auth();
  const email = session?.user?.email;
  if (!isAdminEmail(email)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Admin access required" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    session: result.session,
    email: email!,
  };
}

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export const MAX_BODY_BYTES = 32_768;
export const MAX_SNIPPET_BODY_BYTES = 3_000_000;

export async function readJsonBody<T>(
  request: NextRequest,
  maxBytes = MAX_BODY_BYTES,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBytes) {
    return { ok: false, response: jsonError("Request body too large", 413) };
  }

  try {
    const data = (await request.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, response: jsonError("Invalid JSON body") };
  }
}
