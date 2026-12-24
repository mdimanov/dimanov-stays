import { NextRequest, NextResponse } from "next/server";
import { APARTMENT_NAMES, isApartment, isEmail, isLang } from "@/lib/checkin";
import { getCheckinInfo } from "@/lib/checkinStore";
import { isEmailConfigured, sendCheckinEmail } from "@/lib/email";

// Best-effort limit per IP so the endpoint can't be used to spam mailboxes
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const requests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (requests.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  const limited = recent.length >= MAX_REQUESTS;
  if (!limited) recent.push(now);

  if (recent.length > 0) requests.set(ip, recent);
  else requests.delete(ip);
  return limited;
}

// Public: the check-in information shown on the thank-you page
export async function GET(req: NextRequest) {
  const apartment = req.nextUrl.searchParams.get("apartment");
  const lang = req.nextUrl.searchParams.get("lang");

  if (!isApartment(apartment) || !isLang(lang)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const info = await getCheckinInfo(apartment);
    return NextResponse.json({
      sections: info[lang],
      address: info.address[lang],
      location: info.location,
    });
  } catch (err) {
    console.error("Firestore Admin Error:", err);
    return NextResponse.json(
      { error: "Failed to load check-in information" },
      { status: 500 },
    );
  }
}

// Public: emails the check-in information to the guest who just registered
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { email, apartment, lang } = body;
  if (!isEmail(email) || !isApartment(apartment) || !isLang(lang)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email is not configured" },
      { status: 503 },
    );
  }

  try {
    const info = await getCheckinInfo(apartment);
    const sections = info[lang];
    const address = info.address[lang];
    if (sections.length === 0 && !address && !info.location) {
      return NextResponse.json({ sent: false });
    }

    await sendCheckinEmail({
      to: email.trim(),
      lang,
      apartmentName: APARTMENT_NAMES[apartment][lang],
      sections,
      address,
      location: info.location,
    });
    return NextResponse.json({ sent: true });
  } catch (err) {
    console.error("Check-in email error:", err);
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 },
    );
  }
}
