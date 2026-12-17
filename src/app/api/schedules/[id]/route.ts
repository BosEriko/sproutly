import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authorize";
import { SCHEDULES_COLLECTION } from "@/lib/collections";
import { adminDb } from "@/lib/firebaseAdmin";
import { deleteRecord } from "@/lib/records";
import { parseSchedule } from "@/lib/schedule";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  const denied = await authorize(req);
  if (denied) return denied;

  const schedule = parseSchedule((await req.json()) as Record<string, unknown>);
  if (!schedule) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const ref = adminDb().collection(SCHEDULES_COLLECTION).doc((await params).id);
  if (!(await ref.get()).exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await ref.update({ ...schedule });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const denied = await authorize(req);
  if (denied) return denied;
  return deleteRecord(SCHEDULES_COLLECTION, (await params).id);
}
