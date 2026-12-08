"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowsRightLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useAdminT } from "@/app/admin/translations";
import {
  bookingNights,
  type Booking,
  type BookingProperty,
} from "@/lib/bookings";

// Dimanov 1 (delux) = amber, Dimanov 2 (downtown) = blue; same colours as the dashboard charts
export const PROPERTY_STYLES: Record<
  BookingProperty,
  { band: string; text: string; dot: string; accent: string; ring: string }
> = {
  delux: {
    band: "bg-amber-400",
    text: "text-amber-950",
    dot: "bg-amber-500",
    accent: "border-l-amber-500",
    ring: "ring-amber-500",
  },
  downtown: {
    band: "bg-blue-400",
    text: "text-blue-950",
    dot: "bg-blue-500",
    accent: "border-l-blue-500",
    ring: "ring-blue-500",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");

// Solid dot that stays readable at small sizes; the side of the cell tells arrival (right half) from check-out (left half)
function StayMarker() {
  return (
    <span
      aria-hidden
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-current"
    />
  );
}

type Props = {
  bookings: Booking[];
  properties: readonly BookingProperty[]; // one lane per property
  propertyLabel: (property: BookingProperty) => string;
  year: number;
  month: number; // 0-11
  todayISO: string;
  selectedId?: string | null; // reservation picked on the calendar
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onSelect: (booking: Booking) => void;
};

export default function BookingsCalendar({
  bookings,
  properties,
  propertyLabel,
  year,
  month,
  todayISO,
  selectedId,
  onPrev,
  onNext,
  onToday,
  onSelect,
}: Props) {
  const t = useAdminT();
  // Booking under the mouse; all of its day cells light up together
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;

  const renderLane = (property: BookingProperty, iso: string, day: number) => {
    const col = (offset + day - 1) % 7;
    const style = PROPERTY_STYLES[property];
    const segments = bookings.filter(
      (b) => b.property === property && b.checkIn <= iso && iso <= b.checkOut,
    );

    return (
      <div key={property} className="relative min-h-0 flex-1">
        {segments.map((b) => {
          const arrive = b.checkIn === iso;
          const depart = b.checkOut === iso;
          // While one reservation is picked, the others fade back
          const faded = selectedId ? b.id !== selectedId : false;
          // -right-px runs the band over the day-cell border, so a stay reads as one continuous bar
          const shape = arrive
            ? "left-1/2 -right-px justify-start rounded-l-full pl-1.5"
            : depart
              ? "left-0 right-1/2 justify-end rounded-r-full pr-1.5"
              : "left-0 -right-px";

          // Name is written once per week row, on the first day of the stay or the row
          let label: ReactNode = null;
          if (arrive || (!depart && (col === 0 || day === 1))) {
            const cellsLeft = Math.min(7 - col, daysInMonth - day + 1);
            const daysToOut = bookingNights(iso, b.checkOut);
            const end = daysToOut < cellsLeft ? daysToOut + 0.5 : cellsLeft;
            const start = arrive ? 0.5 : 0;
            const inset = arrive ? 20 : 6;
            label = (
              <span
                key={`${b.id}-label`}
                aria-hidden
                className={`pointer-events-none absolute inset-y-0 z-10 flex items-center truncate text-[10px] leading-none font-medium whitespace-nowrap transition-opacity sm:text-xs ${faded ? "opacity-40" : ""} ${style.text}`}
                style={{
                  left: `calc(${start * 100}% + ${inset}px)`,
                  width: `calc(${(end - start) * 100}% - ${inset + 6}px)`,
                }}
              >
                {b.guest}
              </span>
            );
          }

          return [
            <button
              key={b.id}
              type="button"
              data-booking-band
              aria-pressed={selectedId === b.id}
              onClick={() => onSelect(b)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHoveredId(b.id);
              }}
              onPointerLeave={() => setHoveredId(null)}
              title={`${b.guest}: ${b.checkIn} → ${b.checkOut}`}
              aria-label={`${b.guest}: ${b.checkIn} → ${b.checkOut}`}
              className={`absolute inset-y-0 flex cursor-pointer items-center transition ${hoveredId === b.id ? "brightness-110" : ""} ${faded ? "opacity-40" : ""} ${shape} ${style.band} ${style.text}`}
            >
              {arrive && <StayMarker />}
              {depart && <StayMarker />}
            </button>,
            label,
          ];
        })}
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          {t.months[month]} {year}
        </h2>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onToday}
            className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
          >
            {t.bookingToday}
          </button>
          <button
            type="button"
            onClick={onPrev}
            aria-label={t.bookingPrevMonth}
            className="cursor-pointer rounded-lg border border-line p-1.5 text-foreground transition hover:bg-surface-muted"
          >
            <ChevronLeftIcon className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={t.bookingNextMonth}
            className="cursor-pointer rounded-lg border border-line p-1.5 text-foreground transition hover:bg-surface-muted"
          >
            <ChevronRightIcon className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
        {properties.map((p) => (
          <span key={p} className="inline-flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${PROPERTY_STYLES[p].dot}`}
            />
            {propertyLabel(p)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <StayMarker />
          {t.bookingArrival}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StayMarker />
          {t.bookingCheckOut}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ArrowsRightLeftIcon className="h-4 w-4" aria-hidden />
          {t.bookingSameDay}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border-t border-l border-line">
        <div className="grid grid-cols-7">
          {t.weekdays.map((d) => (
            <div
              key={d}
              className="border-r border-b border-line bg-surface-muted px-1 py-2 text-center text-xs font-semibold text-muted"
            >
              {d}
            </div>
          ))}

          {Array.from({ length: totalCells }, (_, i) => {
            const day = i - offset + 1;
            if (day < 1 || day > daysInMonth) {
              return (
                <div
                  key={i}
                  className="h-16 border-r border-b border-line bg-surface-muted/50 sm:h-20"
                />
              );
            }

            const iso = `${year}-${pad(month + 1)}-${pad(day)}`;
            const isToday = iso === todayISO;
            // Properties where one guest leaves and another arrives on this day
            const turnovers = properties.filter(
              (p) =>
                bookings.some((b) => b.property === p && b.checkOut === iso) &&
                bookings.some((b) => b.property === p && b.checkIn === iso),
            );

            return (
              <div
                key={i}
                className="relative flex h-16 flex-col border-r border-b border-line sm:h-20"
              >
                <span
                  className={`m-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-medium sm:h-6 sm:w-6 ${
                    isToday ? "bg-foreground text-surface" : "text-foreground"
                  }`}
                >
                  {day}
                </span>
                {turnovers.length > 0 && (
                  <span
                    role="img"
                    title={`${t.bookingSameDay}: ${turnovers.map(propertyLabel).join(", ")}`}
                    aria-label={`${t.bookingSameDay}: ${turnovers.map(propertyLabel).join(", ")}`}
                    className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-surface sm:h-6 sm:w-6"
                  >
                    <ArrowsRightLeftIcon
                      className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                      aria-hidden
                    />
                  </span>
                )}
                <div className="flex min-h-0 flex-1 flex-col gap-0.5 pb-1">
                  {properties.map((p) => renderLane(p, iso, day))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
