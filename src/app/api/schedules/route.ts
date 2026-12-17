import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authorize";
import { SCHEDULES_COLLECTION } from "@/lib/collections";
import { adminDb } from "@/lib/firebaseAdmin";
import { parseSchedule } from "@/lib/schedule";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const denied = await authorize(req);
  if (denied) return denied;

  const schedule = parseSchedule((await req.json()) as Record<string, unknown>);
  if (!schedule) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const ref = await adminDb().collection(SCHEDULES_COLLECTION).add(schedule);
  return NextResponse.json({ id: ref.id });
}
