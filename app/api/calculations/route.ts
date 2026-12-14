import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import { calculate, CLEANERS } from "@/lib/calculation";
import { EXPENSE_PAID_BY } from "@/lib/expenses";

const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const MAX_LINES = 500;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

const isAmount = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await db
      .collection("calculations")
      .orderBy("createdAt", "desc")
      .get();

    const calculations = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return NextResponse.json(calculations);
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch calculations" },
      { status: 500 },
    );
  }
}

// Saves one receipt. The client generates the id, so retries are idempotent.
// The result is always computed here from the saved rows.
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
    if (!isRecord(parsed)) throw new Error();
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { earnings, expenses } = body;

  const validEarnings =
    Array.isArray(earnings) &&
    earnings.length <= MAX_LINES &&
    earnings.every(
      (e) =>
        isRecord(e) &&
        isText(e.description, 100) &&
        isText(e.reservation, 100) &&
        isText(e.period, 100) &&
        typeof e.cleaner === "string" &&
        (CLEANERS as readonly string[]).includes(e.cleaner) &&
        isAmount(e.amount),
    );
  const validExpenses =
    Array.isArray(expenses) &&
    expenses.length <= MAX_LINES &&
    expenses.every(
      (x) =>
        isRecord(x) &&
        isText(x.description, 200) &&
        isText(x.category, 50) &&
        typeof x.paidBy === "string" &&
        (EXPENSE_PAID_BY as readonly string[]).includes(x.paidBy) &&
        isAmount(x.amount),
    );

  if (
    !validEarnings ||
    !validExpenses ||
    earnings.length + expenses.length === 0
  ) {
    return NextResponse.json(
      { error: "Invalid calculation data" },
      { status: 400 },
    );
  }

  // Keep only the known fields of each row
  const earningLines = earnings.map((e) => ({
    description: e.description as string,
    reservation: e.reservation as string,
    period: e.period as string,
    cleaner: e.cleaner as string,
    amount: e.amount as number | null,
  }));
  const expenseLines = expenses.map((x) => ({
    description: x.description as string,
    category: x.category as string,
    paidBy: x.paidBy as string,
    amount: x.amount as number | null,
  }));

  try {
    const ref = db.collection("calculations").doc(id);
    const existing = await ref.get();
    const createdAt = existing.exists
      ? (existing.data()?.createdAt as string)
      : new Date().toISOString();

    await ref.set({
      createdAt,
      earnings: earningLines,
      expenses: expenseLines,
      result: calculate(earningLines, expenseLines),
    });

    return NextResponse.json({ id, createdAt });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save calculation" },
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
    await db.collection("calculations").doc(id).delete();
    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to delete calculation" },
      { status: 500 },
    );
  }
}
