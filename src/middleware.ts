import NextAuth from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/auth.config";
import { canAccessRapDev, isAdminEmail } from "@/lib/users/admin";
import { getSessionEmail } from "@/lib/users/session-email";
import {
  isStagingProtectionEnabled,
  isValidStagingAccessCookie,
  STAGING_ACCESS_COOKIE,
} from "@/lib/security/staging-access";
import {
  getPeoplePreviewPassword,
  isPeoplePreviewPath,
  isValidPeoplePreviewCookie,
  PEOPLE_PREVIEW_COOKIE,
} from "@/lib/security/people-preview-access";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/pitch",
  "/privacy",
  "/select-mode",
  "/staging-access",
  "/people-preview-access",
];
const AUTH_API_PREFIX = "/api/auth";
const CRON_API_PREFIX = "/api/cron";
const STAGING_API_PREFIX = "/api/staging";
const PEOPLE_PREVIEW_API_PREFIX = "/api/people-preview";
const DEV_ONLY_PATHS = ["/launch"];

const SENSITIVE_QUERY_KEYS = new Set([
  "token",
  "access_token",
  "refresh_token",
  "session",
  "auth",
  "key",
  "secret",
  "password",
  "credential",
  "id_token",
  "email",
  "userId",
  "user_id",
]);

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; media-src 'self' data: blob:; connect-src 'self' https: wss:; frame-src 'self' https://embed.insightx.network https://app.insightx.network https://app.bubblemaps.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );

  return response;
}

async function enforceStagingAccess(request: NextRequest): Promise<NextResponse | null> {
  if (!isStagingProtectionEnabled()) return null;

  const { pathname } = request.nextUrl;
  if (pathname === "/staging-access" || pathname.startsWith(STAGING_API_PREFIX)) {
    return null;
  }

  const password = process.env.STAGING_ACCESS_PASSWORD?.trim();
  const cookie = request.cookies.get(STAGING_ACCESS_COOKIE)?.value;
  if (await isValidStagingAccessCookie(cookie, password)) return null;

  const redirectUrl = new URL("/staging-access", request.url);
  redirectUrl.searchParams.set("from", pathname);
  return applySecurityHeaders(NextResponse.redirect(redirectUrl));
}

async function enforcePeoplePreviewAccess(request: NextRequest): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  if (pathname === "/people-preview-access" || pathname.startsWith(PEOPLE_PREVIEW_API_PREFIX)) {
    return null;
  }
  if (!isPeoplePreviewPath(pathname)) return null;

  const cookie = request.cookies.get(PEOPLE_PREVIEW_COOKIE)?.value;
  if (await isValidPeoplePreviewCookie(cookie, getPeoplePreviewPassword())) return null;

  if (pathname.startsWith("/api/")) {
    return applySecurityHeaders(
      NextResponse.json({ error: "People preview is locked." }, { status: 403 }),
    );
  }

  const redirectUrl = new URL("/people-preview-access", request.url);
  redirectUrl.searchParams.set("from", pathname);
  return applySecurityHeaders(NextResponse.redirect(redirectUrl));
}

function stripSensitiveQueryParams(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname.startsWith(AUTH_API_PREFIX)) return null;

  let changed = false;
  for (const key of searchParams.keys()) {
    if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
      searchParams.delete(key);
      changed = true;
    }
  }

  if (!changed) return null;

  const url = request.nextUrl.clone();
  url.search = searchParams.toString();
  return applySecurityHeaders(NextResponse.redirect(url));
}

export default auth(async (request) => {
  const stripped = stripSensitiveQueryParams(request);
  if (stripped) return stripped;

  const stagingGate = await enforceStagingAccess(request);
  if (stagingGate) return stagingGate;

  const peopleGate = await enforcePeoplePreviewAccess(request);
  if (peopleGate) return peopleGate;

  const { pathname } = request.nextUrl;
  const session = request.auth;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path);
  const isAuthApi = pathname.startsWith(AUTH_API_PREFIX);
  const isStagingApi = pathname.startsWith(STAGING_API_PREFIX);
  const isPeoplePreviewApi = pathname.startsWith(PEOPLE_PREVIEW_API_PREFIX);

  if (isAuthApi || isStagingApi || isPeoplePreviewApi || pathname.startsWith(CRON_API_PREFIX)) {
    return applySecurityHeaders(NextResponse.next());
  }

  if (pathname.startsWith("/api/")) {
    if (!session?.user?.id) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      );
    }
    return applySecurityHeaders(NextResponse.next());
  }

  if (isPublic) {
    if (session?.user?.id && pathname === "/login") {
      return applySecurityHeaders(NextResponse.redirect(new URL("/market", request.url)));
    }

    if (session?.user?.id && pathname === "/") {
      return applySecurityHeaders(NextResponse.redirect(new URL("/market", request.url)));
    }

    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return applySecurityHeaders(response);
  }

  if (!session?.user?.id) {
    const loginUrl = new URL("/login", request.url);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const email = getSessionEmail(session);
  const isAdmin = isAdminEmail(email) || Boolean(session.user.isAdmin);

  if (pathname === "/select-mode" && session.user.mode) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL(session.user.mode === "dev" ? "/launch" : "/market", request.url)),
    );
  }

  const canUseRapDev = canAccessRapDev(email, session.user.rapDevStatus);

  if (
    DEV_ONLY_PATHS.some((path) => pathname.startsWith(path)) &&
    session.user.mode !== "dev" &&
    !canUseRapDev
  ) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/market", request.url)));
  }

  if (pathname.startsWith("/admin")) {
    if (!isAdmin) {
      const deniedUrl = new URL("/market", request.url);
      deniedUrl.searchParams.set("admin", "denied");
      return applySecurityHeaders(NextResponse.redirect(deniedUrl));
    }
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  response.headers.set("Pragma", "no-cache");
  return applySecurityHeaders(response);
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|mov|webm|ico|ttf|otf|woff|woff2|webmanifest|txt)$).*)",
  ],
};
