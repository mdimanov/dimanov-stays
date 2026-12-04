import { timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

const GUESTS_ACCESS_CODE = "3310";

export function hasGuestsAccess(req: NextRequest): boolean {
  const provided = Buffer.from(req.headers.get("x-access-code") ?? "");
  const expected = Buffer.from(GUESTS_ACCESS_CODE);

  return provided.length === expected.length && timingSafeEqual(provided, expected);
}