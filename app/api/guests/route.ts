import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { hasGuestsAccess } from "@/lib/guestsAccess";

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
