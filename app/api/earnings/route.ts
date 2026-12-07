import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import {
  EARNINGS_DESCRIPTIONS,
  EARNINGS_MONTHS,
  EARNINGS_PROPERTIES,
} from "@/lib/earnings";

const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

const isOneOf = (value: unknown, options: readonly string[]): boolean =>
  value === "" || (typeof value === "string" && options.includes(value));

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await db
      .collection("earnings")
      .orderBy("createdAt", "asc")
      .get();

    const earnings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return NextResponse.json(earnings);
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch earnings" },
      { status: 500 },
    );
  }
}

// Create or update one row. The client generates the id, so retries are idempotent.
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
    date,
    month,
    description,
    property,
    amount,
    reservation,
    period,
    accounted,
  } = body;

  const valid =
    typeof date === "string" &&
    DATE_PATTERN.test(date) &&
    isOneOf(month, EARNINGS_MONTHS) &&
    isOneOf(description, EARNINGS_DESCRIPTIONS) &&
    isOneOf(property, EARNINGS_PROPERTIES) &&
    (amount === null ||
      (typeof amount === "number" && Number.isFinite(amount))) &&
    isText(reservation, 100) &&
    isText(period, 100) &&
    typeof accounted === "boolean";

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid earning data" },
      { status: 400 },
    );
  }

  try {
    const ref = db.collection("earnings").doc(id);
    const now = new Date().toISOString();
    const existing = await ref.get();

    await ref.set(
      {
        date,
        month,
        description,
        property,
        amount,
        reservation,
        period,
        accounted,
        updatedAt: now,
        ...(existing.exists ? {} : { createdAt: now }),
      },
      { merge: true },
    );

    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save earning" },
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
    await db.collection("earnings").doc(id).delete();
    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to delete earning" },
      { status: 500 },
    );
  }
}
