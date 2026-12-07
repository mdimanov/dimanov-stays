import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import { EARNINGS_MONTHS, EARNINGS_PROPERTIES } from "@/lib/earnings";
import { EXPENSE_CATEGORIES, EXPENSE_PAID_BY } from "@/lib/expenses";

const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

// "" means "not chosen"
const isOneOf = (value: unknown, options: readonly string[]): boolean =>
  value === "" || (typeof value === "string" && options.includes(value));

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await db
      .collection("expenses")
      .orderBy("createdAt", "asc")
      .get();

    const expenses = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return NextResponse.json(expenses);
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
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
    category,
    property,
    amount,
    paidBy,
    accounted,
  } = body;

  const valid =
    typeof date === "string" &&
    DATE_PATTERN.test(date) &&
    isOneOf(month, EARNINGS_MONTHS) &&
    isText(description, 200) &&
    isOneOf(category, EXPENSE_CATEGORIES) &&
    isOneOf(property, EARNINGS_PROPERTIES) &&
    (amount === null ||
      (typeof amount === "number" && Number.isFinite(amount))) &&
    typeof paidBy === "string" &&
    (EXPENSE_PAID_BY as readonly string[]).includes(paidBy) &&
    typeof accounted === "boolean";

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid expense data" },
      { status: 400 },
    );
  }

  try {
    const ref = db.collection("expenses").doc(id);
    const now = new Date().toISOString();
    const existing = await ref.get();

    await ref.set(
      {
        date,
        month,
        description,
        category,
        property,
        amount,
        paidBy,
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
      { error: "Failed to save expense" },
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
    await db.collection("expenses").doc(id).delete();
    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to delete expense" },
      { status: 500 },
    );
  }
}
