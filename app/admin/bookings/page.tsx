"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeftStartOnRectangleIcon,
  ArrowRightEndOnRectangleIcon,
  ArrowsRightLeftIcon,
  BanknotesIcon,
  MoonIcon,
  PencilSquareIcon,
  PlusIcon,
  ReceiptPercentIcon,
  UserIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { BellAlertIcon } from "@heroicons/react/24/solid";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import AdminTitle from "@/app/admin/AdminTitle";
import BookingsCalendar, {
  PROPERTY_STYLES,
} from "@/app/admin/bookings/BookingsCalendar";
import { useAdminT } from "@/app/admin/translations";
import { useLang } from "@/app/context/LangContext";
import BookingFormModal from "@/components/BookingFormModal";
import { BookingsSkeleton } from "@/components/AdminSkeletons";
import ConfirmModal from "@/components/ConfirmModal";
import DeleteButton from "@/components/DeleteButton";
import {
  BOOKING_PROPERTIES,
  bookingNights,
  type Booking,
  type BookingProperty,
} from "@/lib/bookings";

type Selection = "all" | BookingProperty;

// crypto.randomUUID is unavailable on plain-http LAN addresses
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const byCheckIn = (a: Booking, b: Booking) =>
  a.checkIn.localeCompare(b.checkIn) || a.checkOut.localeCompare(b.checkOut);

export default function BookingsPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const { lang } = useLang();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selection, setSelection] = useState<Selection>("all");
  const [view, setView] = useState<{ year: number; month: number } | null>(
    null,
  );
  // "new" opens an empty form, a booking opens it for editing
  const [editing, setEditing] = useState<Booking | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Booking | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Booking picked on the calendar; its card in the list is highlighted
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const res = await fetch("/api/bookings", {
          headers: { "x-access-code": accessCode },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load bookings");
        setBookings(((await res.json()) as Booking[]).sort(byCheckIn));
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [accessCode]);

  const closeForm = useCallback(() => setEditing(null), []);

  useEffect(() => {
    if (!highlightedId) return;
    document
      .getElementById(`booking-${highlightedId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [highlightedId]);

  // A click anywhere else clears the highlight; calendar bands and the
  // highlighted card itself handle their own clicks
  useEffect(() => {
    if (!highlightedId) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-booking-band]")) return;
      if (target.closest(`#booking-${CSS.escape(highlightedId)}`)) return;
      setHighlightedId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [highlightedId]);

  const handleSaved = (saved: Booking) => {
    setBookings((prev) =>
      [...prev.filter((b) => b.id !== saved.id), saved].sort(byCheckIn),
    );
    setEditing(null);
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setToDelete(null);
    setDeleteError(null);
  }, [deleting]);

  const confirmDelete = async () => {
    if (!toDelete) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(
        `/api/bookings?id=${encodeURIComponent(toDelete.id)}`,
        { method: "DELETE", headers: { "x-access-code": accessCode } },
      );
      if (!res.ok) throw new Error("Delete failed");

      setBookings((prev) => prev.filter((b) => b.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError(t.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  if (loading || loadFailed) {
    return (
      <div>
        <div className="mb-6">
          <AdminTitle page="bookings" />
        </div>
        {loadFailed ? (
          <p role="alert" className="text-sm text-red-600">
            {t.genericError}
          </p>
        ) : (
          <BookingsSkeleton />
        )}
      </div>
    );
  }

  const locale = lang === "bg" ? "bg-BG" : "en-IE";
  const propertyLabel = (p: BookingProperty) =>
    p === "delux" ? t.propDelux : t.propDowntown;
  const money = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${iso}T00:00:00Z`));

  const selectionOptions: {
    value: Selection;
    label: string;
    shortLabel: string;
    tinyLabel: string;
  }[] = [
    {
      value: "all",
      label: t.allProperties,
      shortLabel: t.all,
      tinyLabel: t.all,
    },
    ...BOOKING_PROPERTIES.map((p) => ({
      value: p,
      label: propertyLabel(p),
      shortLabel: p === "delux" ? "Delux" : "Downtown",
      tinyLabel: p === "delux" ? "D1" : "D2",
    })),
  ];
  const lanes: readonly BookingProperty[] =
    selection === "all" ? BOOKING_PROPERTIES : [selection];

  const visible = bookings.filter(
    (b) => selection === "all" || b.property === selection,
  );

  // Open on the next stay (or today's month when nothing is coming up)
  const now = new Date();
  const todayISO = toISO(now);
  const upcoming = visible.filter((b) => b.checkOut >= todayISO);
  const past = visible.filter((b) => b.checkOut < todayISO).reverse();
  // Visible bookings are sorted by arrival, so this is the next arrival from today on
  const nextBookingId = visible.find((b) => b.checkIn >= todayISO)?.id;
  const focusISO = upcoming[0]
    ? upcoming[0].checkIn > todayISO
      ? upcoming[0].checkIn
      : todayISO
    : todayISO;
  const current = view ?? {
    year: Number(focusISO.slice(0, 4)),
    month: Number(focusISO.slice(5, 7)) - 1,
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(current.year, current.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  };

  const renderCard = (b: Booking, isPast: boolean) => {
    const nights = bookingNights(b.checkIn, b.checkOut);
    const style = PROPERTY_STYLES[b.property];
    // Same property: another guest leaves on our arrival day / arrives on our check-out day
    const leavingToday = bookings.find(
      (o) =>
        o.id !== b.id && o.property === b.property && o.checkOut === b.checkIn,
    );
    const arrivingToday = bookings.find(
      (o) =>
        o.id !== b.id && o.property === b.property && o.checkIn === b.checkOut,
    );

    return (
      <article
        key={b.id}
        id={`booking-${b.id}`}
        className={`flex scroll-mt-20 flex-col rounded-2xl border border-l-4 border-line bg-surface p-4 shadow-card transition ${style.accent} ${
          b.id === highlightedId
            ? `ring-1 ${style.ring}`
            : highlightedId
              ? "opacity-40 grayscale"
              : isPast
                ? "opacity-70"
                : ""
        }`}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <UserIcon className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-foreground">
              {b.guest}
            </h3>
            <p className="mt-0.5 inline-flex items-center gap-2 text-sm text-muted">
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {propertyLabel(b.property)}
            </p>
            {b.id === nextBookingId && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-green-600 px-2 py-0.5 text-xs font-semibold text-white motion-safe:animate-pulse">
                <BellAlertIcon className="h-3 w-3" aria-hidden />
                {t.bookingUpcoming}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setEditing(b)}
              aria-label={t.bookingEditAria(b.guest)}
              title={t.bookingEditAria(b.guest)}
              className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-brand-soft hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
            >
              <PencilSquareIcon className="h-5 w-5" aria-hidden />
            </button>
            <DeleteButton
              label={t.deleteAria(b.guest)}
              onClick={() => setToDelete(b)}
            />
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 text-foreground">
            <ArrowRightEndOnRectangleIcon
              className="h-5 w-5 shrink-0 text-muted"
              aria-hidden
            />
            <dt className="text-muted">{t.bookingArrival}:</dt>
            <dd className="font-medium">{formatDate(b.checkIn)}</dd>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <ArrowLeftStartOnRectangleIcon
              className="h-5 w-5 shrink-0 text-muted"
              aria-hidden
            />
            <dt className="text-muted">{t.bookingCheckOut}:</dt>
            <dd className="font-medium">{formatDate(b.checkOut)}</dd>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <MoonIcon className="h-5 w-5 shrink-0 text-muted" aria-hidden />
            <dt className="sr-only">{t.colNights}</dt>
            <dd className="font-medium">{t.bookingNights(nights)}</dd>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <UsersIcon className="h-5 w-5 shrink-0 text-muted" aria-hidden />
            <dt className="sr-only">
              {t.bookingAdults} / {t.bookingChildren}
            </dt>
            <dd className="font-medium">
              {t.bookingAdultsCount(b.adults)}
              {b.children > 0 &&
                `, ${t.bookingChildrenCount(b.children)}${
                  b.childrenAges?.length
                    ? ` (${t.bookingAgesLabel(b.childrenAges)})`
                    : ""
                }`}
            </dd>
          </div>
        </dl>

        {(leavingToday || arrivingToday) && (
          <div className="mt-4 space-y-1.5 rounded-xl bg-surface-muted px-3 py-2 text-sm font-medium text-foreground">
            {leavingToday && (
              <p className="flex items-start gap-2">
                <ArrowsRightLeftIcon
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden
                />
                {t.bookingSameDayBefore(leavingToday.guest)}
              </p>
            )}
            {arrivingToday && (
              <p className="flex items-start gap-2">
                <ArrowsRightLeftIcon
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden
                />
                {t.bookingSameDayAfter(arrivingToday.guest)}
              </p>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-stretch justify-between gap-3 border-t border-line pt-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                <BanknotesIcon className="h-4 w-4 shrink-0" aria-hidden />
                {t.bookingRevenue}
              </p>
              <p className="mt-0.5 text-base font-bold text-foreground">
                {money(b.revenue)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                <ReceiptPercentIcon className="h-4 w-4 shrink-0" aria-hidden />
                {t.bookingCommission}
              </p>
              <p className="mt-0.5 text-base font-bold text-foreground">
                {money(b.commission)}
              </p>
            </div>
            <div className="w-px self-stretch bg-line" aria-hidden />
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                <MoonIcon className="h-4 w-4 shrink-0" aria-hidden />
                {t.bookingAvgNight}
              </p>
              <p className="mt-0.5 text-base font-bold text-foreground">
                {nights > 0 ? money((b.revenue - b.commission) / nights) : "–"}
              </p>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div>
      <div className="mb-6">
        <AdminTitle page="bookings" />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div
          role="group"
          aria-label={t.colProperty}
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1"
        >
          {selectionOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={selection === option.value}
              onClick={() => setSelection(option.value)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                selection === option.value
                  ? "bg-brand text-brand-contrast"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              <span className="min-[400px]:hidden">{option.tinyLabel}</span>
              <span className="hidden min-[400px]:inline sm:hidden">
                {option.shortLabel}
              </span>
              <span className="hidden sm:inline">{option.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand p-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover min-[400px]:px-4 sm:ml-auto"
        >
          <PlusIcon className="h-5 w-5" aria-hidden />
          <span className="sr-only min-[400px]:not-sr-only">
            {t.bookingAdd}
          </span>
        </button>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <BookingsCalendar
          bookings={visible}
          properties={lanes}
          propertyLabel={propertyLabel}
          year={current.year}
          month={current.month}
          todayISO={todayISO}
          selectedId={highlightedId}
          onPrev={() => shiftMonth(-1)}
          onNext={() => shiftMonth(1)}
          onToday={() =>
            setView({ year: now.getFullYear(), month: now.getMonth() })
          }
          onSelect={(b) =>
            setHighlightedId((prev) => (prev === b.id ? null : b.id))
          }
        />

        {visible.length === 0 ? (
          <p className="text-sm text-muted">{t.bookingsEmpty}</p>
        ) : (
          <div className="grid content-start gap-4 lg:grid-cols-2">
            {upcoming.map((b) => renderCard(b, false))}
            {past.map((b) => renderCard(b, true))}
          </div>
        )}
      </div>

      {editing !== null && (
        <BookingFormModal
          key={editing === "new" ? "new" : editing.id}
          booking={editing === "new" ? null : editing}
          bookings={bookings}
          defaultProperty={selection === "all" ? "" : selection}
          newId={newId}
          accessCode={accessCode}
          onSaved={handleSaved}
          onClose={closeForm}
        />
      )}

      <ConfirmModal
        open={toDelete !== null}
        title={t.bookingDeleteTitle}
        message={
          <>
            {t.bookingDeleteConfirm}{" "}
            <strong className="font-semibold text-foreground">
              {toDelete?.guest ?? ""}
            </strong>
            ?<p className="block">{t.deleteWarning}</p>
          </>
        }
        confirmLabel={deleting ? t.deleting : t.deleteButton}
        cancelLabel={t.cancel}
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDeleteModal}
      />
    </div>
  );
}
