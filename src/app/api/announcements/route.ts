import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
} from "@/lib/announcements/store";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireDevMode,
} from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, undefined, 120);
  if (limited) return limited;

  const announcements = await listAnnouncements();
  return NextResponse.json({ announcements });
}

const createSchema = z.object({
  kind: z.enum(["video", "live"]),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(500).optional(),
  mediaUrl: z.string().trim().url().max(512),
  isLive: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const devResult = await requireDevMode();
  if (!devResult.ok) return devResult.response;

  const limited = rateLimit(request, devResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid announcement payload.");
  }

  const session = await auth();
  const announcement = await createAnnouncement(parsed.data, {
    userId: devResult.session.userId,
    name: session?.user?.name ?? "Rap Dev",
    image: session?.user?.image ?? null,
  });

  return NextResponse.json({ announcement }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const devResult = await requireDevMode();
  if (!devResult.ok) return devResult.response;

  const limited = rateLimit(request, devResult.session.userId, 20);
  if (limited) return limited;

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Missing announcement id.");

  const removed = await deleteAnnouncement(id, devResult.session.userId);
  if (!removed) return jsonError("Announcement not found.", 404);

  return NextResponse.json({ ok: true });
}
