import { NextRequest, NextResponse } from "next/server";
import { runGenesisSunsetJob } from "@/lib/launch/genesis-sunset-job";
import { jsonError } from "@/lib/security/api-guard";

function authorizeCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!authorizeCron(request)) {
    return jsonError("Unauthorized", 401);
  }

  const result = await runGenesisSunsetJob();
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
