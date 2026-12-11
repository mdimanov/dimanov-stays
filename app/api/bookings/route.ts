import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import { BOOKING_PROPERTIES, MAX_CHILD_AGE, isValidDate } from "@/lib/bookings";

const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

const isCount = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= 50;

const isMoney = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1_000_000;

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await db
      .collection("bookings")
      .orderBy("checkIn", "asc")
      .get();

    const bookings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return NextResponse.json(bookings);
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 },
    );
  }
}

// Create or update one booking. The client generates the id, so retries are idempotent.
export async function PUT(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id || !ID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid id is required" },
      { status: 400 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const {
    guest,
    property,
    checkIn,
    checkOut,
    adults,
    children,
    childrenAges,
    revenue,
    commission,
  } = body;

  const valid =
    typeof guest === "string" &&
    guest.trim().length > 0 &&
    guest.length <= 100 &&
    typeof property === "string" &&
    (BOOKING_PROPERTIES as readonly string[]).includes(property) &&
    isValidDate(checkIn) &&
    isValidDate(checkOut) &&
    checkOut > checkIn &&
    isCount(adults) &&
    isCount(children) &&
    Array.isArray(childrenAges) &&
    childrenAges.length === children &&
    childrenAges.every(
      (age) =>
        typeof age === "number" &&
        Number.isInteger(age) &&
        age >= 1 &&
        age <= MAX_CHILD_AGE,
    ) &&
    isMoney(revenue) &&
    isMoney(commission);

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid booking data" },
      { status: 400 },
    );
  }

  try {
    const ref = db.collection("bookings").doc(id);
    const now = new Date().toISOString();
    const existing = await ref.get();

    await ref.set(
      {
        guest: guest.trim(),
        property,
        checkIn,
        checkOut,
        adults,
        children,
        childrenAges,
        revenue,
        commission,
        updatedAt: now,
        ...(existing.exists ? {} : { createdAt: now }),
      },
      { merge: true },
    );

    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save booking" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id || !ID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid id is required" },
      { status: 400 },
    );
  }

  try {
    // Deleting a missing document succeeds, so retries are safe
    await db.collection("bookings").doc(id).delete();
    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to delete booking" },
      { status: 500 },
    );
  }
}
