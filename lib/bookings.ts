import { EARNINGS_PROPERTIES } from "@/lib/earnings";

export type BookingProperty = (typeof EARNINGS_PROPERTIES)[number];

export type Booking = {
  id: string;
  guest: string;
  property: BookingProperty;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  adults: number;
  children: number;
  childrenAges?: number[]; // one age (0-17) per child
  revenue: number;
  commission: number;
};

export const BOOKING_PROPERTIES = EARNINGS_PROPERTIES;

export const MAX_CHILD_AGE = 17;

const MS_PER_DAY = 86_400_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Strict YYYY-MM-DD check that also rejects dates such as 2027-02-31
export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

const utcDay = (date: string) => Date.parse(`${date}T00:00:00Z`);

export function bookingNights(checkIn: string, checkOut: string): number {
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) return 0;
  return Math.max(
    0,
    Math.round((utcDay(checkOut) - utcDay(checkIn)) / MS_PER_DAY),
  );
}

// Stays are [checkIn, checkOut): a guest leaving on the day another arrives is not a clash
export function bookingsOverlap(
  a: Pick<Booking, "checkIn" | "checkOut">,
  b: Pick<Booking, "checkIn" | "checkOut">,
): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}
