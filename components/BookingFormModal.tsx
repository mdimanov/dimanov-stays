"use client";

import { FormEvent, useEffect, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useAdminT } from "@/app/admin/translations";
import {
  BOOKING_PROPERTIES,
  bookingNights,
  bookingsOverlap,
  isValidDate,
  MAX_CHILD_AGE,
  type Booking,
} from "@/lib/bookings";
import { parseAmount } from "@/lib/earnings";
import DatePicker from "@/components/DatePicker";

type Props = {
  booking: Booking | null; // null = a new booking
  bookings: Booking[];
  defaultProperty: string;
  newId: () => string;
  accessCode: string;
  onSaved: (booking: Booking) => void;
  onClose: () => void;
};

const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-foreground scheme-light focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none dark:scheme-dark";
const labelClass = "mb-1 block text-sm font-semibold text-foreground";

const nextDay = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);

const money = (n: number) => (n ? n.toFixed(2) : "");

export default function BookingFormModal({
  booking,
  bookings,
  defaultProperty,
  newId,
  accessCode,
  onSaved,
  onClose,
}: Props) {
  const t = useAdminT();
  const [guest, setGuest] = useState(booking?.guest ?? "");
  const [property, setProperty] = useState<string>(
    booking?.property ?? defaultProperty,
  );
  const [checkIn, setCheckIn] = useState(booking?.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(booking?.checkOut ?? "");
  const [adults, setAdults] = useState(String(booking?.adults ?? 2));
  const [children, setChildren] = useState(String(booking?.children ?? 0));
  const [childrenAges, setChildrenAges] = useState<string[]>(
    (booking?.childrenAges ?? []).map(String),
  );
  const [revenue, setRevenue] = useState(money(booking?.revenue ?? 0));
  const [commission, setCommission] = useState(money(booking?.commission ?? 0));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, saving]);

  const handleCheckIn = (value: string) => {
    setCheckIn(value);
    if (isValidDate(value) && (!isValidDate(checkOut) || checkOut <= value)) {
      setCheckOut(nextDay(value));
    }
  };

  const nights = bookingNights(checkIn, checkOut);
  const childCount = Math.min(
    50,
    Math.max(0, Math.round(Number(children) || 0)),
  );

  const setChildAge = (index: number, value: string) =>
    setChildrenAges((prev) => {
      const next = Array.from({ length: childCount }, (_, i) => prev[i] ?? "1");
      next[index] = value;
      return next;
    });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !guest.trim() ||
      !property ||
      !isValidDate(checkIn) ||
      !isValidDate(checkOut)
    ) {
      setError(t.bookingErrRequired);
      return;
    }
    if (checkOut <= checkIn) {
      setError(t.bookingErrDates);
      return;
    }

    const next: Booking = {
      id: booking?.id ?? newId(),
      guest: guest.trim(),
      property: property as Booking["property"],
      checkIn,
      checkOut,
      adults: Math.max(0, Math.round(Number(adults) || 0)),
      children: childCount,
      childrenAges: Array.from({ length: childCount }, (_, i) =>
        Math.min(MAX_CHILD_AGE, Math.max(1, Number(childrenAges[i]) || 1)),
      ),
      revenue: Math.max(0, parseAmount(revenue) ?? 0),
      commission: Math.max(0, parseAmount(commission) ?? 0),
    };

    const clash = bookings.some(
      (b) =>
        b.id !== next.id &&
        b.property === next.property &&
        bookingsOverlap(b, next),
    );
    if (clash) {
      setError(t.bookingErrOverlap);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const { id, ...payload } = next;
      const res = await fetch(`/api/bookings?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-access-code": accessCode,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
      onSaved(next);
    } catch (err) {
      console.error(err);
      setError(t.saveFailed);
      setSaving(false);
    }
  };

  const propertyLabel = (key: string) =>
    key === "delux" ? t.propDelux : t.propDowntown;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 backdrop-blur-sm sm:p-6"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-form-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-lg rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-8"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2
            id="booking-form-title"
            className="text-xl font-semibold text-foreground"
          >
            {booking ? t.bookingEdit : t.bookingAdd}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t.cancel}
            className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-surface-muted hover:text-foreground"
          >
            <XMarkIcon className="h-6 w-6" aria-hidden />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="booking-guest" className={labelClass}>
              {t.bookingGuest}
            </label>
            <input
              id="booking-guest"
              type="text"
              maxLength={100}
              autoFocus
              value={guest}
              onChange={(e) => setGuest(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="booking-property" className={labelClass}>
              {t.colProperty}
            </label>
            <select
              id="booking-property"
              value={property}
              onChange={(e) => setProperty(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" />
              {BOOKING_PROPERTIES.map((key) => (
                <option key={key} value={key}>
                  {propertyLabel(key)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="booking-in" className={labelClass}>
              {t.bookingArrival}
            </label>
            <DatePicker
              id="booking-in"
              value={checkIn}
              onChange={handleCheckIn}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="booking-out" className={labelClass}>
              {t.bookingCheckOut}
            </label>
            <DatePicker
              id="booking-out"
              min={checkIn || undefined}
              value={checkOut}
              onChange={setCheckOut}
              className={fieldClass}
            />
          </div>

          {nights > 0 && (
            <p className="text-sm text-muted sm:col-span-2">
              {t.bookingNights(nights)}
            </p>
          )}

          <div>
            <label htmlFor="booking-adults" className={labelClass}>
              {t.bookingAdults}
            </label>
            <input
              id="booking-adults"
              type="number"
              min={0}
              max={50}
              value={adults}
              onChange={(e) => setAdults(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="booking-children" className={labelClass}>
              {t.bookingChildren}
            </label>
            <input
              id="booking-children"
              type="number"
              min={0}
              max={50}
              value={children}
              onChange={(e) => setChildren(e.target.value)}
              className={fieldClass}
            />
          </div>

          {childCount > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3">
              {Array.from({ length: childCount }, (_, i) => (
                <div key={i}>
                  <label
                    htmlFor={`booking-child-age-${i}`}
                    className={labelClass}
                  >
                    {t.bookingChildAge(i + 1)}
                  </label>
                  <select
                    id={`booking-child-age-${i}`}
                    value={Number(childrenAges[i]) >= 1 ? childrenAges[i] : "1"}
                    onChange={(e) => setChildAge(i, e.target.value)}
                    className={`${fieldClass} cursor-pointer`}
                  >
                    {Array.from({ length: MAX_CHILD_AGE }, (_, i) => (
                      <option key={i + 1} value={String(i + 1)}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          <div>
            <label htmlFor="booking-revenue" className={labelClass}>
              {t.bookingRevenue} (€)
            </label>
            <input
              id="booking-revenue"
              type="text"
              inputMode="decimal"
              value={revenue}
              onChange={(e) =>
                setRevenue(e.target.value.replace(/[^\d.,]/g, ""))
              }
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="booking-commission" className={labelClass}>
              {t.bookingCommission} (€)
            </label>
            <input
              id="booking-commission"
              type="text"
              inputMode="decimal"
              value={commission}
              onChange={(e) =>
                setCommission(e.target.value.replace(/[^\d.,]/g, ""))
              }
              className={fieldClass}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="cursor-pointer rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? t.bookingSaving : t.bookingSave}
          </button>
        </div>
      </form>
    </div>
  );
}
