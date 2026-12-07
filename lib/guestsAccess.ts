import { timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

export function hasGuestsAccess(req: NextRequest): boolean {
  const accessCode = process.env.ADMIN_ACCESS_CODE;
  if (!accessCode) return false;

  const provided = Buffer.from(req.headers.get("x-access-code") ?? "");
  const expected = Buffer.from(accessCode);

  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}
