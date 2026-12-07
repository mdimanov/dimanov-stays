import { NextRequest, NextResponse } from "next/server";
import { hasGuestsAccess } from "@/lib/guestsAccess";

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
