import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authorize";
import { VITAMINS_COLLECTION } from "@/lib/collections";
import { isDateKey } from "@/lib/dateKey";
import { vitaminsEmbed } from "@/lib/embeds";
import { createRecord } from "@/lib/records";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const denied = await authorize(req);
  if (denied) return denied;

  const { date } = (await req.json()) as { date?: unknown };
  if (!isDateKey(date)) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  return createRecord(req, VITAMINS_COLLECTION, { date }, () => vitaminsEmbed(date), date);
}
