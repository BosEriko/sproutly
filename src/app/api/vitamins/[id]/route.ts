import type { NextRequest } from "next/server";
import { authorize } from "@/lib/authorize";
import { VITAMINS_COLLECTION } from "@/lib/collections";
import { deleteRecord } from "@/lib/records";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(req: NextRequest, { params }: Context) {
  const denied = await authorize(req);
  if (denied) return denied;
  return deleteRecord(VITAMINS_COLLECTION, (await params).id);
}
