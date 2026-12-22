import { NextRequest, NextResponse } from "next/server";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import { isApartment, parseSections } from "@/lib/checkin";
import { getCheckinInfo, saveCheckinInfo } from "@/lib/checkinStore";

// Admin only: both languages of one apartment, for editing
export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apartment = req.nextUrl.searchParams.get("apartment");
  if (!isApartment(apartment)) {
    return NextResponse.json({ error: "Invalid apartment" }, { status: 400 });
  }

  try {
    return NextResponse.json(await getCheckinInfo(apartment));
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to load check-in information" },
      { status: 500 },
    );
  }
}

// Admin only: replace the check-in information of one apartment
export async function PUT(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apartment = req.nextUrl.searchParams.get("apartment");
  if (!isApartment(apartment)) {
    return NextResponse.json({ error: "Invalid apartment" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const bg = parseSections(body.bg);
  const en = parseSections(body.en);
  if (!bg || !en) {
    return NextResponse.json(
      { error: "Invalid check-in information" },
      { status: 400 },
    );
  }

  try {
    await saveCheckinInfo(apartment, { bg, en });
    return NextResponse.json({ bg, en });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save check-in information" },
      { status: 500 },
    );
  }
}