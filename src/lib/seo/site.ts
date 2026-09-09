import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/constants";

const DEFAULT_DESCRIPTION =
  "Discover artist memecoins, check safety, trade on Solana, and manage your vault.";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

export function absoluteUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

export function createPageMetadata(input: {
  title: string;
  description?: string;
  path: string;
  index?: boolean;
}): Metadata {
  const description = input.description ?? DEFAULT_DESCRIPTION;
  const index = input.index ?? true;

  return {
    title: input.title,
    description,
    alternates: {
      canonical: absoluteUrl(input.path),
    },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title: `${input.title} · ${BRAND_NAME}`,
      description,
      url: absoluteUrl(input.path),
      siteName: BRAND_NAME,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: `${input.title} · ${BRAND_NAME}`,
      description,
    },
  };
}

export function getRootMetadata(): Metadata {
  const siteUrl = getSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${BRAND_NAME} · Rapper Memecoin Terminal`,
      template: `%s · ${BRAND_NAME}`,
    },
    description: DEFAULT_DESCRIPTION,
    applicationName: BRAND_NAME,
    robots: { index: true, follow: true },
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      title: `${BRAND_NAME} · Rapper Memecoin Terminal`,
      description: DEFAULT_DESCRIPTION,
      url: siteUrl,
      siteName: BRAND_NAME,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: `${BRAND_NAME} · Rapper Memecoin Terminal`,
      description: DEFAULT_DESCRIPTION,
    },
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: BRAND_NAME,
      statusBarStyle: "black-translucent",
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/favicon.png", type: "image/png", sizes: "180x180" }],
    },
  };
}

export function getOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: BRAND_NAME,
    description: DEFAULT_DESCRIPTION,
    url: getSiteUrl(),
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web, iOS",
  };
}
