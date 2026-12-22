import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";
import { BULGARIAN, GUEST_APARTMENTS, GUEST_SEXES } from "@/lib/guests";
import { isValidDate } from "@/lib/bookings";
import { isEmail } from "@/lib/checkin";

const ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

// Admin only: create or update one guest. The client generates the id for new guests.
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

  const { fullName, egn, idNumber, birthDate, citizenship, sex, apartment } =
    body;

  const valid =
    isText(fullName, 100) &&
    fullName.trim() !== "" &&
    isText(idNumber, 50) &&
    idNumber.trim() !== "" &&
    isText(citizenship, 100) &&
    citizenship.trim() !== "" &&
    isText(egn, 20) &&
    (citizenship.trim() !== BULGARIAN || egn.trim() !== "") &&
    isValidDate(birthDate) &&
    typeof sex === "string" &&
    (GUEST_SEXES as readonly string[]).includes(sex) &&
    typeof apartment === "string" &&
    (GUEST_APARTMENTS as readonly string[]).includes(apartment);

  if (!valid) {
    return NextResponse.json({ error: "Invalid guest data" }, { status: 400 });
  }

  try {
    const ref = db.collection("guests").doc(id);
    const existing = await ref.get();
    const createdAt: string =
      (existing.exists && existing.data()?.createdAt) ||
      new Date().toISOString();

    await ref.set(
      {
        fullName: fullName.trim(),
        egn: egn.trim(),
        idNumber: idNumber.trim(),
        birthDate,
        citizenship: citizenship.trim(),
        sex,
        apartment,
        createdAt,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );

    return NextResponse.json({ id, createdAt });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save guest" },
      { status: 500 },
    );
  }
}

// Admin only: mark many guests as registered (or not) in one batch
export async function PATCH(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { ids, registered } = body;
  const valid =
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.length <= 400 &&
    ids.every((id) => typeof id === "string" && ID_PATTERN.test(id)) &&
    typeof registered === "boolean";

  if (!valid) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const batch = db.batch();
    const updatedAt = new Date().toISOString();
    for (const id of ids as string[]) {
      batch.update(db.collection("guests").doc(id), { registered, updatedAt });
    }
    await batch.commit();

    return NextResponse.json({ count: (ids as string[]).length, registered });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to update guests" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();

    // Basic validation
    const isBulgarian = data.citizenship === "Българин";
    const requiredFields = [
      "fullName",
      "idNumber",
      "birthDate",
      "citizenship",
      "sex",
      "apartment",
      ...(isBulgarian ? ["egn"] : []),
    ];
    for (const field of requiredFields) {
      if (typeof data[field] !== "string" || !data[field].trim()) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 },
        );
      }
    }

    // Only the first guest of a booking carries the contact email
    if (data.email !== undefined && !isEmail(data.email)) {
      return NextResponse.json({ error: "email is invalid" }, { status: 400 });
    }

    // Use Admin SDK to write to Firestore
    const docRef = await db.collection("guests").add({
      ...data,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ id: docRef.id, ...data });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to save guest" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!id || id.includes("/")) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const docRef = db.collection("guests").doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    await docRef.delete();
    return NextResponse.json({ id });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to delete guest" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  if (!hasGuestsAccess(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await db
      .collection("guests")
      .orderBy("createdAt", "desc")
      .get(); // Admin SDK uses .get() on the query

    const guests = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json(guests);
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch guests" },
      { status: 500 },
    );
  }
}
