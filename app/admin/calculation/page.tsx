"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import AdminTitle from "@/app/admin/AdminTitle";
import { useAdminT } from "@/app/admin/translations";
import { useLang } from "@/app/context/LangContext";
import { Skeleton } from "@/components/AdminSkeletons";
import ConfirmModal from "@/components/ConfirmModal";
import DeleteButton from "@/components/DeleteButton";
import {
  calculate,
  CLEANERS,
  DEFAULT_CLEANER,
  formatCents,
  OTHER_CLEANER,
  type Calculation,
  type EarningLine,
  type ExpenseLine,
  type Person,
  type SavedCalculation,
} from "@/lib/calculation";
import type { Earning } from "@/lib/earnings";
import type { Expense } from "@/lib/expenses";

const money = (amount: number | null) => (amount ?? 0).toFixed(2);

// crypto.randomUUID is unavailable on plain-http LAN addresses
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

const formatDate = (date: Date, lang: string) =>
  date.toLocaleDateString(lang === "bg" ? "bg-BG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const checkboxClass = "h-4 w-4 shrink-0 cursor-pointer accent-brand";

export default function CalculationPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const { lang } = useLang();

  // Only rows that are not accounted yet; accounting a calculation removes its rows
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [saved, setSaved] = useState<SavedCalculation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [earningIds, setEarningIds] = useState<Set<string>>(new Set());
  const [expenseIds, setExpenseIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Kept until a calculation is fully saved, so a retry overwrites instead of duplicating
  const pendingId = useRef<string | null>(null);
  const [toDelete, setToDelete] = useState<SavedCalculation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Who cleaned each selected booking (earning id -> name); Gosho unless changed
  const [cleaners, setCleaners] = useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();
    const headers = { "x-access-code": accessCode };

    const load = async () => {
      try {
        const [earningsRes, expensesRes, savedRes] = await Promise.all([
          fetch("/api/earnings", { headers, signal: controller.signal }),
          fetch("/api/expenses", { headers, signal: controller.signal }),
          fetch("/api/calculations", { headers, signal: controller.signal }),
        ]);
        if (!earningsRes.ok || !expensesRes.ok || !savedRes.ok) {
          throw new Error("Load failed");
        }

        const earningsData: Earning[] = await earningsRes.json();
        const expensesData: Expense[] = await expensesRes.json();
        // Newest first, like the earnings and expenses pages
        setEarnings(earningsData.filter((e) => !e.accounted).reverse());
        setExpenses(expensesData.filter((x) => x.accounted !== true).reverse());
        setSaved(await savedRes.json());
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

  const selectedEarnings = earnings.filter((e) => earningIds.has(e.id));
  const selectedExpenses = expenses.filter((x) => expenseIds.has(x.id));
  const hasSelection = selectedEarnings.length + selectedExpenses.length > 0;
  const cleanerOf = (id: string) => cleaners[id] ?? DEFAULT_CLEANER;
  const cleanerName = (name: string) =>
    name === OTHER_CLEANER ? t.calcCleanerOther : name;
  // Earnings as they appear on the receipt, with who cleaned each booking
  const earningLines: EarningLine[] = selectedEarnings.map(
    ({ id, description, reservation, period, amount }) => ({
      description,
      reservation,
      period,
      amount,
      cleaner: cleanerOf(id),
    }),
  );
  const result = calculate(earningLines, selectedExpenses);

  const toggle = (
    setIds: typeof setEarningIds,
    id: string,
    checked: boolean,
  ) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const toggleAll = (
    setIds: typeof setEarningIds,
    ids: string[],
    checked: boolean,
  ) => setIds(checked ? new Set(ids) : new Set());

  // Saves the receipt first, then marks its rows as accounted and moves it to the history
  const markAccounted = async () => {
    setSaving(true);
    setSaveFailed(false);
    const headers = {
      "Content-Type": "application/json",
      "x-access-code": accessCode,
    };

    const put = async (url: string, id: string, payload: object) => {
      const res = await fetch(`${url}?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
      return res;
    };

    const expenseLines: ExpenseLine[] = selectedExpenses.map(
      ({ description, category, paidBy, amount }) => ({
        description,
        category,
        paidBy,
        amount,
      }),
    );

    try {
      const id = (pendingId.current ??= newId());
      const res = await put("/api/calculations", id, {
        earnings: earningLines,
        expenses: expenseLines,
      });
      const { createdAt }: { createdAt: string } = await res.json();

      await Promise.all([
        ...selectedEarnings.map(
          ({
            id,
            date,
            month,
            description,
            property,
            amount,
            reservation,
            period,
          }) =>
            put("/api/earnings", id, {
              date,
              month,
              description,
              property: property ?? "",
              amount,
              reservation,
              period,
              accounted: true,
            }),
        ),
        ...selectedExpenses.map(
          ({
            id,
            date,
            month,
            description,
            category,
            property,
            amount,
            paidBy,
          }) =>
            put("/api/expenses", id, {
              date,
              month,
              description,
              category,
              property: property ?? "",
              amount,
              paidBy,
              accounted: true,
            }),
        ),
      ]);

      setSaved((prev) => [
        {
          id,
          createdAt,
          earnings: earningLines,
          expenses: expenseLines,
          result: calculate(earningLines, expenseLines),
        },
        ...prev,
      ]);
      setEarnings((prev) => prev.filter((e) => !earningIds.has(e.id)));
      setExpenses((prev) => prev.filter((x) => !expenseIds.has(x.id)));
      setEarningIds(new Set());
      setExpenseIds(new Set());
      pendingId.current = null;
    } catch (err) {
      console.error(err);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setToDelete(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(
        `/api/calculations?id=${encodeURIComponent(toDelete.id)}`,
        { method: "DELETE", headers: { "x-access-code": accessCode } },
      );
      if (!res.ok) throw new Error("Delete failed");

      setSaved((prev) => prev.filter((s) => s.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError(t.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  const propertyLabel = (property?: string) =>
    property === "delux"
      ? t.propDelux
      : property === "downtown"
        ? t.propDowntown
        : "";

  const sectionClass =
    "overflow-hidden rounded-2xl border border-line bg-surface shadow-card";

  const listHeader = (
    title: string,
    ids: string[],
    selected: Set<string>,
    setIds: typeof setEarningIds,
  ) => {
    const selectedCount = ids.filter((id) => selected.has(id)).length;
    const allSelected = ids.length > 0 && selectedCount === ids.length;

    return (
      <div className="border-b border-line bg-surface-muted">
        <label
          className={`flex items-center gap-3 px-4 py-3 ${
            ids.length === 0 ? "" : "cursor-pointer hover:bg-line/40"
          }`}
        >
          <input
            type="checkbox"
            className={checkboxClass}
            disabled={ids.length === 0}
            checked={allSelected}
            // Dash shown when only some of the rows are selected
            ref={(el) => {
              if (el) el.indeterminate = selectedCount > 0 && !allSelected;
            }}
            onChange={(e) => toggleAll(setIds, ids, e.target.checked)}
          />
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        </label>
      </div>
    );
  };

  const rowClass =
    "flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-surface-muted";

  const skeleton = (
    <div className="space-y-3 p-4" role="status" aria-busy="true">
      <span className="sr-only">{t.loading}</span>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-5 w-full" />
      ))}
    </div>
  );

  return (
    <div>
      <div className="mb-6">
        <AdminTitle page="calculation" />
      </div>

      {loadFailed && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t.genericError}
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_30rem]">
        <div className="space-y-6">
          <section className={sectionClass}>
            {listHeader(
              t.calcEarnings,
              earnings.map((e) => e.id),
              earningIds,
              setEarningIds,
            )}
            {loading ? (
              skeleton
            ) : earnings.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">
                {t.calcNoEarnings}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {earnings.map((e) => (
                  <li key={e.id}>
                    <label className={rowClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={earningIds.has(e.id)}
                        onChange={(ev) =>
                          toggle(setEarningIds, e.id, ev.target.checked)
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-foreground">
                          {[e.description, e.reservation]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {[
                            e.date || e.month,
                            e.period,
                            propertyLabel(e.property),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      {earningIds.has(e.id) && (
                        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted">
                          {t.calcCleaner}:
                          <select
                            aria-label={t.calcCleaner}
                            value={cleanerOf(e.id)}
                            onChange={(ev) =>
                              setCleaners((prev) => ({
                                ...prev,
                                [e.id]: ev.target.value,
                              }))
                            }
                            className="cursor-pointer rounded-lg border border-line bg-surface px-2 py-1 text-xs text-foreground focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none"
                          >
                            {CLEANERS.map((name) => (
                              <option key={name} value={name}>
                                {cleanerName(name)}
                              </option>
                            ))}
                          </select>
                        </span>
                      )}
                      <span className="w-20 shrink-0 text-right font-semibold tabular-nums text-foreground">
                        {money(e.amount)} €
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={sectionClass}>
            {listHeader(
              t.calcExpenses,
              expenses.map((x) => x.id),
              expenseIds,
              setExpenseIds,
            )}
            {loading ? (
              skeleton
            ) : expenses.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">
                {t.calcNoExpenses}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {expenses.map((x) => (
                  <li key={x.id}>
                    <label className={rowClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={expenseIds.has(x.id)}
                        onChange={(ev) =>
                          toggle(setExpenseIds, x.id, ev.target.checked)
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-foreground">
                          {x.description ||
                            (x.category
                              ? t.expenseCategoryLabels[
                                  x.category as keyof typeof t.expenseCategoryLabels
                                ]
                              : "—")}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {[
                            x.date || x.month,
                            t.calcPaidBy(x.paidBy),
                            propertyLabel(x.property),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {money(x.amount)} €
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Next to the tables on wide screens, a centered row below them otherwise */}
        <div className="mx-auto w-full max-w-xl xl:max-w-none">
          {hasSelection ? (
            <>
              <Receipt
                result={result}
                earnings={earningLines}
                expenses={selectedExpenses}
                date={formatDate(new Date(), lang)}
              />
              {saveFailed && (
                <p role="alert" className="mt-4 text-sm text-red-600">
                  {t.saveFailed}
                </p>
              )}
              {/* Sticks to the bottom of the screen while a long receipt is scrolled */}
              <div className="sticky bottom-0 z-10 -mx-1 mt-4 bg-background px-1 py-3">
                <button
                  type="button"
                  onClick={markAccounted}
                  disabled={saving}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-green-600 px-6 py-5 text-lg font-bold text-white shadow-lg transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-400 dark:text-sky-950 dark:hover:bg-sky-300"
                >
                  <CheckCircleIcon className="h-7 w-7" aria-hidden />
                  {saving ? t.bookingSaving : t.calcMarkAccounted}
                </button>
              </div>
            </>
          ) : (
            <div className="drop-shadow-lg">
              <div
                className="flex min-h-120 items-center justify-center bg-white px-8 py-10 text-center font-mono text-sm text-neutral-500"
                style={TORN_EDGES}
              >
                {t.calcHint}
              </div>
            </div>
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-bold text-foreground">
            {t.calcSaved}
          </h2>
          <div className="flex items-start gap-8 overflow-x-auto px-2 pt-2 pb-6">
            {[...saved]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((s) => (
                <div key={s.id} className="relative w-96 shrink-0">
                  <div className="absolute top-4 right-4 z-10 rounded-full bg-white">
                    <DeleteButton
                      label={t.deleteButton}
                      onClick={() => setToDelete(s)}
                    />
                  </div>
                  <Receipt
                    result={s.result}
                    earnings={s.earnings}
                    expenses={s.expenses}
                    date={formatDate(new Date(s.createdAt), lang)}
                  />
                </div>
              ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={toDelete !== null}
        title={t.calcDeleteTitle}
        message={
          <>
            {t.calcDeleteConfirm}{" "}
            <strong className="font-semibold text-foreground">
              {toDelete ? formatDate(new Date(toDelete.createdAt), lang) : ""}
            </strong>
            ?<p className="block">{t.calcDeleteNote}</p>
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

// Zigzag "ripped paper" edges, intersected so the receipt is torn at both ends
const TORN_BOTTOM =
  "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg)";
const TORN_TOP =
  "conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg)";

const TORN_EDGES: CSSProperties = {
  maskImage: `${TORN_BOTTOM}, ${TORN_TOP}`,
  maskSize: "14px 100%",
  maskPosition: "50%",
  maskComposite: "intersect",
  WebkitMaskImage: `${TORN_BOTTOM}, ${TORN_TOP}`,
  WebkitMaskSize: "14px 100%",
  WebkitMaskPosition: "50%",
  WebkitMaskComposite: "source-in",
};

function Receipt({
  result,
  earnings,
  expenses,
  date,
}: {
  result: Calculation;
  earnings: EarningLine[];
  expenses: ExpenseLine[];
  date: string;
}) {
  const t = useAdminT();
  const eur = (cents: number) => `${formatCents(cents)} €`;
  const signed = (cents: number) => (cents > 0 ? `+${eur(cents)}` : eur(cents));
  const cleanerName = (name: string) =>
    name === OTHER_CLEANER ? t.calcCleanerOther : name;
  // Only bookings cleaned by Caf or Gosho have a fee; older receipts charged every booking
  const feeBookings =
    (result.caf.cleanings ?? result.bookings) + (result.gosho.cleanings ?? 0);

  const line = (label: string, value: string, bold = false) => (
    <div className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span className="min-w-0 wrap-break-word">{label}</span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
  // The key figures of the bill share this one highlighted style
  const keyLine = (label: string, value: string) => (
    <div className="mt-2 border-t border-neutral-300 pt-2">
      {line(label, value, true)}
    </div>
  );
  const divider = (
    <hr className="my-5 border-t border-dashed border-neutral-400" />
  );

  // Who sends the money: Caf holds the earnings, so normally Caf pays Gosho
  const from = result.transfer >= 0 ? "Caf" : "Gosho";
  const to = result.transfer >= 0 ? "Gosho" : "Caf";

  const person = (name: string, p: Person, feeLabel: string) => (
    <div>
      <p className="mb-2 font-bold tracking-widest uppercase">{name}</p>
      <div className="space-y-1.5 text-neutral-600">
        {line(t.calcShare, eur(p.share))}
        {p.settlement !== 0 && line(t.calcSettlement, signed(p.settlement))}
        {p.fee !== 0 && line(feeLabel, signed(p.fee))}
      </div>
      <div className="mt-2 border-t border-neutral-300 pt-2">
        {line(t.total, eur(p.total), true)}
      </div>
    </div>
  );

  return (
    // The wrapper carries the shadow because the mask below would clip it
    <div className="drop-shadow-lg">
      <div
        className="bg-white px-6 pt-10 pb-10 font-mono text-sm text-neutral-900 sm:px-8"
        style={TORN_EDGES}
      >
        <div className="text-center">
          <p className="text-xl font-extrabold tracking-widest uppercase">
            Dimanov Apartments
          </p>
          <p className="mt-1 tracking-widest uppercase">{t.calcReceipt}</p>
          <p className="text-neutral-500">{date}</p>
        </div>

        {divider}

        <p className="mb-2 font-bold tracking-widest uppercase">
          {t.calcReceiptEarnings} · {t.calcBookingsCount(result.bookings)}
        </p>
        <div className="space-y-2 text-neutral-600">
          {earnings.map((e, i) => (
            <div key={i}>
              {line(
                [e.reservation || e.description, e.period]
                  .filter(Boolean)
                  .join(" · ") || "—",
                eur(Math.round((e.amount ?? 0) * 100)),
              )}
              {e.cleaner && (
                <p className="text-neutral-400">
                  {t.calcCleaner}: {cleanerName(e.cleaner)}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 space-y-1.5 border-t border-neutral-300 pt-2">
          {line(t.total, eur(result.earnings), true)}
          {result.fee > 0 && (
            <div className="text-neutral-600">
              {line(t.calcFee(feeBookings), `-${eur(result.fee)}`)}
            </div>
          )}
        </div>

        {divider}

        {line(t.calcToSplit, eur(result.pool ?? result.earnings), true)}

        {divider}

        <p className="mb-2 font-bold tracking-widest uppercase">
          {t.calcReceiptExpenses}
        </p>
        <div className="space-y-2 text-neutral-600">
          {expenses.length === 0 && <p>—</p>}
          {expenses.map((x, i) => (
            <div key={i}>
              {line(
                `${
                  x.description ||
                  (x.category
                    ? t.expenseCategoryLabels[
                        x.category as keyof typeof t.expenseCategoryLabels
                      ]
                    : "—")
                } (${x.paidBy})`,
                `-${eur(Math.round((x.amount ?? 0) * 100))}`,
              )}
            </div>
          ))}
        </div>
        {keyLine(t.total, `-${eur(result.expenses)}`)}

        {divider}

        <p className="mb-2 font-bold tracking-widest uppercase">
          {t.calcExpenseSplit}
        </p>
        <div className="space-y-1.5 text-neutral-600">
          {line(t.calcExpensesPaid("Caf"), eur(result.expensesCaf))}
          {line(t.calcExpensesPaid("Gosho"), eur(result.expensesGosho))}
        </div>
        {result.settlement === 0 ? (
          <p className="mt-3 font-bold">{t.calcExpensesEven}</p>
        ) : (
          <>
            {keyLine(
              result.settlement > 0
                ? t.calcReturns("Caf", "Gosho")
                : t.calcReturns("Gosho", "Caf"),
              eur(Math.abs(result.settlement)),
            )}
            <div className="mt-2">
              <p className="text-neutral-500">
                ½ ({eur(Math.max(result.expensesCaf, result.expensesGosho))} −{" "}
                {eur(Math.min(result.expensesCaf, result.expensesGosho))})
              </p>
            </div>
          </>
        )}

        {divider}

        <div className="space-y-6">
          {person(
            "Caf",
            result.caf,
            t.calcFee(result.caf.cleanings ?? result.bookings),
          )}
          {person(
            "Gosho",
            result.gosho,
            t.calcFee(result.gosho.cleanings ?? result.bookings),
          )}
        </div>

        {divider}

        <div className="rounded-lg bg-neutral-900 px-3 py-4 text-center text-white">
          {result.transfer === 0 ? (
            <p className="font-bold">{t.calcSettled}</p>
          ) : (
            <>
              <p className="tracking-widest uppercase">
                {t.calcSends(from, to)}
              </p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">
                {eur(Math.abs(result.transfer))}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
