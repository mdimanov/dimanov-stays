"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useLang } from "@/app/context/LangContext";
import { isValidDate } from "@/lib/bookings";

type Props = {
  value: string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  min?: string;
  required?: boolean;
  className?: string;
};

const POPUP_WIDTH = 288;
const POPUP_HEIGHT = 360;

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const display = (v: string) =>
  isValidDate(v) ? v.split("-").reverse().join(".") : "";
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const selectClass =
  "cursor-pointer rounded-lg border border-line bg-surface px-2 py-1 text-sm font-semibold text-foreground scheme-light focus:ring-2 focus:ring-brand/30 focus:outline-none dark:scheme-dark";

export default function DatePicker({
  value,
  onChange,
  id,
  name,
  min,
  required,
  className = "",
}: Props) {
  const { lang } = useLang();
  const locale = lang === "bg" ? "bg-BG" : "en-GB";
  const labels =
    lang === "bg"
      ? {
          today: "Днес",
          clear: "Изчисти",
          prev: "Предишен месец",
          next: "Следващ месец",
          month: "Месец",
          year: "Година",
          placeholder: "ДД.ММ.ГГГГ",
        }
      : {
          today: "Today",
          clear: "Clear",
          prev: "Previous month",
          next: "Next month",
          month: "Month",
          year: "Year",
          placeholder: "DD.MM.YYYY",
        };

  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");
  const [view, setView] = useState({ year: 0, month: 0 });
  const [position, setPosition] = useState<{
    left: number;
    top?: number;
    bottom?: number;
  }>({ left: 0 });

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popupRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    // Capture phase, so Escape closes only the picker and not a modal behind it
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onScroll = (e: Event) => {
      if (!popupRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const close = () => setOpen(false);

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const openPicker = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const todayISO = toISO(new Date());
    const base = isValidDate(value)
      ? value
      : min && isValidDate(min)
        ? min
        : todayISO;
    setToday(todayISO);
    setView({
      year: Number(base.slice(0, 4)),
      month: Number(base.slice(5, 7)) - 1,
    });

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - POPUP_WIDTH - 8),
    );
    const roomBelow = window.innerHeight - rect.bottom;
    setPosition(
      roomBelow >= POPUP_HEIGHT || roomBelow >= rect.top
        ? { left, top: rect.bottom + 4 }
        : { left, bottom: window.innerHeight - rect.top + 4 },
    );
    setOpen(true);
  };

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const shiftMonth = (delta: number) =>
    setView((v) => {
      const d = new Date(Date.UTC(v.year, v.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });

  // Monday first
  const offset =
    (new Date(Date.UTC(view.year, view.month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(
    Date.UTC(view.year, view.month + 1, 0),
  ).getUTCDate();
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7;

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    upper(
      new Intl.DateTimeFormat(locale, {
        weekday: "short",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2024, 0, 1 + i))), // 2024-01-01 is a Monday
    ),
  );
  const months = Array.from({ length: 12 }, (_, i) =>
    upper(
      new Intl.DateTimeFormat(locale, {
        month: "long",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2024, i, 1))),
    ),
  );

  const thisYear = Number(today.slice(0, 4)) || view.year;
  const firstYear = Math.min(thisYear - 110, view.year);
  const lastYear = Math.max(thisYear + 10, view.year);
  const years = Array.from(
    { length: lastYear - firstYear + 1 },
    (_, i) => lastYear - i,
  );

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`${className} flex items-center justify-between gap-2 text-left`}
      >
        <span className={value ? "" : "text-muted"}>
          {display(value) || labels.placeholder}
        </span>
        <CalendarDaysIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden />
      </button>
      {/* Keeps native form validation and FormData working */}
      <input
        tabIndex={-1}
        aria-hidden
        name={name}
        required={required}
        value={value}
        onChange={() => {}}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />

      {open &&
        createPortal(
          <div
            ref={popupRef}
            role="dialog"
            aria-label={labels.placeholder}
            style={{ ...position, width: POPUP_WIDTH }}
            className="fixed z-60 rounded-2xl border border-line bg-surface p-3 shadow-card"
          >
            <div className="mb-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label={labels.prev}
                className="cursor-pointer rounded-lg p-1.5 text-foreground transition hover:bg-surface-muted"
              >
                <ChevronLeftIcon className="h-5 w-5" aria-hidden />
              </button>
              <select
                aria-label={labels.month}
                value={view.month}
                onChange={(e) =>
                  setView((v) => ({ ...v, month: Number(e.target.value) }))
                }
                className={`${selectClass} min-w-0 flex-1`}
              >
                {months.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label={labels.year}
                value={view.year}
                onChange={(e) =>
                  setView((v) => ({ ...v, year: Number(e.target.value) }))
                }
                className={selectClass}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label={labels.next}
                className="cursor-pointer rounded-lg p-1.5 text-foreground transition hover:bg-surface-muted"
              >
                <ChevronRightIcon className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="grid grid-cols-7 justify-items-center text-xs font-semibold text-muted">
              {weekdays.map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 justify-items-center gap-y-1">
              {Array.from({ length: cells }, (_, i) => {
                const day = i - offset + 1;
                if (day < 1 || day > daysInMonth) return <span key={i} />;

                const iso = `${view.year}-${pad(view.month + 1)}-${pad(day)}`;
                const disabled = !!min && iso < min;
                const selected = iso === value;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={disabled}
                    onClick={() => pick(iso)}
                    className={`h-9 w-9 rounded-full text-sm transition ${
                      selected
                        ? "bg-brand font-semibold text-brand-contrast"
                        : "text-foreground hover:bg-brand-soft"
                    } ${iso === today && !selected ? "ring-1 ring-brand" : ""} ${
                      disabled
                        ? "cursor-not-allowed opacity-30"
                        : "cursor-pointer"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-sm font-semibold">
              <button
                type="button"
                disabled={!!min && today < min}
                onClick={() => pick(today)}
                className="cursor-pointer rounded-lg px-2 py-1 text-brand transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                {labels.today}
              </button>
              {!required && value && (
                <button
                  type="button"
                  onClick={() => pick("")}
                  className="cursor-pointer rounded-lg px-2 py-1 text-muted transition hover:bg-surface-muted"
                >
                  {labels.clear}
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
