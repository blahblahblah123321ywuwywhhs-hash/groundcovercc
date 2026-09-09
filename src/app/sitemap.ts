import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/site";

const PUBLIC_ROUTES = [
  "/",
  "/hoarding",
  "/feed",
  "/announcements",
  "/leaderboard",
  "/premiere",
  "/demo",
  "/vault",
  "/dictionary",
  "/login",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return PUBLIC_ROUTES.map((path) => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: path === "/" ? "hourly" : "daily",
    priority: path === "/" ? 1 : 0.7,
  }));
}
