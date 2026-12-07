"use client";

import type { ReactNode } from "react";
import {
  ArrowLeftStartOnRectangleIcon,
  ArrowRightEndOnRectangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useAdminT } from "@/app/admin/translations";
import {
  bookingNights,
  type Booking,
  type BookingProperty,
} from "@/lib/bookings";

// Same colours as the dashboard charts: Delux = brand, Downtown = amber
export const PROPERTY_STYLES: Record<
  BookingProperty,
  { band: string; text: string; dot: string; accent: string }
> = {
  delux: {
    band: "bg-brand",
    text: "text-brand-contrast",
    dot: "bg-brand",
    accent: "border-l-brand",
  },
  downtown: {
    band: "bg-amber-400",
    text: "text-amber-950",
    dot: "bg-amber-400",
    accent: "border-l-amber-400",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");

type Props = {
  bookings: Booking[];
  properties: readonly BookingProperty[]; // one lane per property
  propertyLabel: (property: BookingProperty) => string;
  year: number;
  month: number; // 0-11
  todayISO: string;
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
  onPrev,
  onNext,
  onToday,
  onSelect,
}: Props) {
  const t = useAdminT();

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
          const shape = arrive
            ? "left-1/2 right-0 justify-start rounded-l-full pl-1"
            : depart
              ? "left-0 right-1/2 justify-end rounded-r-full pr-1"
              : "inset-x-0";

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
                className={`pointer-events-none absolute inset-y-0 z-10 flex items-center truncate text-[10px] leading-none font-semibold whitespace-nowrap sm:text-xs ${style.text}`}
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
              onClick={() => onSelect(b)}
              title={`${b.guest}: ${b.checkIn} → ${b.checkOut}`}
              aria-label={`${b.guest}: ${b.checkIn} → ${b.checkOut}`}
              className={`absolute inset-y-0 flex cursor-pointer items-center transition hover:brightness-110 ${shape} ${style.band} ${style.text}`}
            >
              {arrive && (
                <ArrowRightEndOnRectangleIcon
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden
                />
              )}
              {depart && (
                <ArrowLeftStartOnRectangleIcon
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden
                />
              )}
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
          <ArrowRightEndOnRectangleIcon className="h-4 w-4" aria-hidden />
          {t.bookingArrival}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ArrowLeftStartOnRectangleIcon className="h-4 w-4" aria-hidden />
          {t.bookingCheckOut}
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
