"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import {
  BanknotesIcon,
  CheckCircleIcon,
  FunnelIcon,
  PlusIcon,
  TrashIcon,
  XCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import AdminTitle from "@/app/admin/AdminTitle";
import ConfirmModal from "@/components/ConfirmModal";
import DatePicker from "@/components/DatePicker";
import { TableSkeletonRows } from "@/components/AdminSkeletons";
import DeleteButton from "@/components/DeleteButton";
import { useAdminT } from "@/app/admin/translations";
import { rowYear, yearOptionsOf } from "@/lib/earnings";
import {
  EARNINGS_MONTHS,
  EARNINGS_PROPERTIES,
  parseAmount,
} from "@/lib/earnings";
import {
  DEFAULT_PAID_BY,
  EXPENSE_CATEGORIES,
  EXPENSE_PAID_BY,
  type Expense,
} from "@/lib/expenses";

type Row = {
  id: string;
  date: string;
  month: string;
  description: string;
  category: string;
  property: string;
  amount: string;
  paidBy: string;
  accounted: boolean;
  persisted: boolean; // false until the row has been saved once
};

type Field = Exclude<keyof Row, "id" | "accounted" | "persisted">;

// crypto.randomUUID is unavailable on plain-http LAN addresses
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

const emptyRow = (
  paidBy: string = DEFAULT_PAID_BY,
  month: string = "",
  property: string = "",
): Row => ({
  id: newId(),
  date: "",
  month,
  description: "",
  category: "",
  property,
  amount: "",
  paidBy,
  accounted: false,
  persisted: false,
});

const fromServer = (e: Expense): Row => ({
  id: e.id,
  date: e.date,
  month: e.month,
  description: e.description,
  category: e.category,
  property: e.property ?? "",
  amount: e.amount === null ? "" : e.amount.toFixed(2),
  paidBy: e.paidBy,
  accounted: e.accounted === true,
  persisted: true,
});

// The default "Paid by" value doesn't count as content
const isEmpty = (r: Row) =>
  !r.accounted &&
  [r.date, r.month, r.description, r.category, r.property, r.amount].every(
    (v) => v.trim() === "",
  ) &&
  r.paidBy === DEFAULT_PAID_BY;

const toPayload = (r: Row) => ({
  date: r.date,
  month: r.month.trim(),
  description: r.description.trim(),
  category: r.category,
  property: r.property,
  amount: parseAmount(r.amount),
  paidBy: r.paidBy,
  accounted: r.accounted,
});

const inputClass =
  "h-9 w-full bg-transparent px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand/50";
const headClass =
  "border border-line px-2 py-2 text-left text-sm font-semibold";
const filterSelectClass =
  "cursor-pointer rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-foreground focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none";
const numberInput =
  "text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export default function ExpensesPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [rowToDelete, setRowToDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [rowsToDelete, setRowsToDelete] = useState<Row[] | null>(null);
  const [filterPaidBy, setFilterPaidBy] = useState("all");
  const [filterProperty, setFilterProperty] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Rows edited since their last save, and a per-row queue so saves run in order
  const dirtyIds = useRef(new Set<string>());
  const saveQueue = useRef(new Map<string, Promise<void>>());

  useEffect(() => {
    const controller = new AbortController();

    const loadExpenses = async () => {
      try {
        const res = await fetch("/api/expenses", {
          headers: { "x-access-code": accessCode },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load expenses");

        const data: Expense[] = await res.json();
        setRows(data.map(fromServer).reverse()); // newest first
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadExpenses();
    return () => controller.abort();
  }, [accessCode]);

  const updateField = (id: string, field: Field, value: string) => {
    dirtyIds.current.add(id);
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
  };

  const saveRow = (row: Row) => {
    dirtyIds.current.delete(row.id);

    const previous = saveQueue.current.get(row.id) ?? Promise.resolve();
    const next = previous.then(async () => {
      try {
        const res = await fetch(
          `/api/expenses?id=${encodeURIComponent(row.id)}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "x-access-code": accessCode,
            },
            body: JSON.stringify(toPayload(row)),
          },
        );
        if (!res.ok) throw new Error("Save failed");

        setRows((prev) =>
          prev.map((r) => (r.id === row.id ? { ...r, persisted: true } : r)),
        );
        setSaveFailed(false);
      } catch (err) {
        console.error(err);
        dirtyIds.current.add(row.id);
        setSaveFailed(true);
      }
    });
    saveQueue.current.set(row.id, next);
  };

  // Save when focus leaves the row, like committing an edited spreadsheet row
  const handleRowBlur = (e: FocusEvent<HTMLTableRowElement>, row: Row) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    if (!dirtyIds.current.has(row.id)) return;

    if (!row.persisted && isEmpty(row)) {
      dirtyIds.current.delete(row.id);
      return;
    }

    // Show the amount rounded to 2 decimals, exactly as it is saved
    const parsed = parseAmount(row.amount);
    if (parsed !== null && parsed.toFixed(2) !== row.amount) {
      row = { ...row, amount: parsed.toFixed(2) };
      const rounded = row;
      setRows((prev) => prev.map((r) => (r.id === rounded.id ? rounded : r)));
    }
    saveRow(row);
  };

  const removeRowLocally = (id: string) => {
    dirtyIds.current.delete(id);
    saveQueue.current.delete(id);
    setRows((prev) => prev.filter((r) => r.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const requestDelete = (row: Row) => {
    // A new row that was never filled in has nothing to confirm or delete
    if (!row.persisted && isEmpty(row)) {
      removeRowLocally(row.id);
      return;
    }
    setRowToDelete(row);
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setRowToDelete(null);
    setDeleteError(null);
  }, [deleting]);

  const confirmDelete = async () => {
    if (!rowToDelete) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      // Let any in-flight save finish first so it can't recreate the row
      await saveQueue.current.get(rowToDelete.id);

      const res = await fetch(
        `/api/expenses?id=${encodeURIComponent(rowToDelete.id)}`,
        { method: "DELETE", headers: { "x-access-code": accessCode } },
      );
      if (!res.ok) throw new Error("Delete failed");

      removeRowLocally(rowToDelete.id);
      setRowToDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError(t.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  const closeBulkDeleteModal = useCallback(() => {
    if (deleting) return;
    setRowsToDelete(null);
    setDeleteError(null);
  }, [deleting]);

  const confirmBulkDelete = async () => {
    if (!rowsToDelete) return;

    setDeleting(true);
    setDeleteError(null);
    const results = await Promise.allSettled(
      rowsToDelete.map(async (row) => {
        // Let any in-flight save finish first so it can't recreate the row
        await saveQueue.current.get(row.id);

        const res = await fetch(
          `/api/expenses?id=${encodeURIComponent(row.id)}`,
          { method: "DELETE", headers: { "x-access-code": accessCode } },
        );
        if (!res.ok) throw new Error("Delete failed");

        removeRowLocally(row.id);
      }),
    );

    // Rows that could not be deleted stay in the modal so the delete can be retried
    const failed = rowsToDelete.filter(
      (_, i) => results[i].status === "rejected",
    );
    if (failed.length > 0) {
      console.error(`Failed to delete ${failed.length} expenses`);
      setRowsToDelete(failed);
      setDeleteError(t.deleteFailed);
    } else {
      setRowsToDelete(null);
    }
    setDeleting(false);
  };

  const visibleRows = rows.filter(
    (r) =>
      (filterPaidBy === "all" || r.paidBy === filterPaidBy) &&
      (filterProperty === "all" || r.property === filterProperty) &&
      (filterMonth === "all" || r.month === filterMonth) &&
      (filterYear === "all" || rowYear(r.date) === filterYear),
  );

  // Only rows that are visible count as selected
  const selectedRows = visibleRows.filter((r) => selectedIds.has(r.id));
  const hasSelection = selectedRows.length > 0;
  const unaccountMode = hasSelection && selectedRows.every((r) => r.accounted);
  const allSelected =
    visibleRows.length > 0 && selectedRows.length === visibleRows.length;

  const total = (hasSelection ? selectedRows : visibleRows).reduce(
    (sum, r) => sum + (parseAmount(r.amount) ?? 0),
    0,
  );

  const toggleSelected = (id: string, checked: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggleSelectAll = (checked: boolean) =>
    setSelectedIds(checked ? new Set(visibleRows.map((r) => r.id)) : new Set());

  // Accounts the selected rows, or removes the accounting when all of them already are
  const applyAccounted = () => {
    const updated = selectedRows.map((r) => ({
      ...r,
      accounted: !unaccountMode,
    }));
    const byId = new Map(updated.map((r) => [r.id, r]));
    setRows((prev) => prev.map((r) => byId.get(r.id) ?? r));
    updated.forEach(saveRow);
    setSelectedIds(new Set());
  };

  const textCell = (
    row: Row,
    field: Field,
    options: {
      type?: string;
      className?: string;
      suffix?: string;
      decimal?: boolean;
    } = {},
  ) => (
    <td className="border border-line p-0">
      <div className="relative">
        <input
          type={options.type ?? "text"}
          inputMode={options.decimal ? "decimal" : undefined}
          value={row[field]}
          onChange={(e) =>
            updateField(
              row.id,
              field,
              options.decimal
                ? e.target.value.replace(/[^\d.,-]/g, "")
                : e.target.value,
            )
          }
          className={`${inputClass} ${options.suffix ? "pr-7" : ""} ${options.className ?? ""}`}
        />
        {options.suffix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-sm text-muted"
          >
            {options.suffix}
          </span>
        )}
      </div>
    </td>
  );

  const dateCell = (row: Row) => (
    <td className="border border-line p-0">
      <DatePicker
        value={row.date}
        onChange={(value) => updateField(row.id, "date", value)}
        className={inputClass}
      />
    </td>
  );

  const selectCell = (
    row: Row,
    field: Field,
    options: { value: string; label: string }[],
    allowEmpty = true,
  ) => (
    <td className="border border-line p-0">
      <select
        value={row[field]}
        onChange={(e) => updateField(row.id, field, e.target.value)}
        className={`${inputClass} cursor-pointer`}
      >
        {allowEmpty && (
          <option value="" className="bg-surface text-foreground" />
        )}
        {options.map((o) => (
          <option
            key={o.value}
            value={o.value}
            className="bg-surface text-foreground"
          >
            {o.label}
          </option>
        ))}
      </select>
    </td>
  );

  const years = yearOptionsOf(rows.map((r) => r.date));
  const monthOptions = EARNINGS_MONTHS.map((value, i) => ({
    value,
    label: t.months[i],
  }));
  const categoryOptions = EXPENSE_CATEGORIES.map((value) => ({
    value,
    label: t.expenseCategoryLabels[value],
  }));
  const paidByOptions = EXPENSE_PAID_BY.map((value) => ({
    value,
    label: value,
  }));
  const propertyOptions = EARNINGS_PROPERTIES.map((value) => ({
    value,
    label: value === "delux" ? t.propDelux : t.propDowntown,
  }));

  const activeFilterCount = [
    filterPaidBy,
    filterProperty,
    filterMonth,
    filterYear,
  ].filter((f) => f !== "all").length;

  const clearFilters = () => {
    setFilterPaidBy("all");
    setFilterProperty("all");
    setFilterMonth("all");
    setFilterYear("all");
  };

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <AdminTitle page="expenses" />
        </div>
        <div className="min-w-44 shrink-0 rounded-2xl border border-l-4 border-line border-l-brand bg-surface p-4 shadow-card">
          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <BanknotesIcon className="h-4 w-4" aria-hidden />
            {hasSelection ? t.selectedTotal : t.total}
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
            {total.toFixed(2)} €
          </p>
        </div>
      </div>

      {loadFailed && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t.genericError}
        </p>
      )}
      {saveFailed && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t.saveFailed}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            // A new row has no date yet, so it belongs to the current year
            if (filterYear !== "all") setFilterYear(rowYear(""));
            setRows((prev) => [
              emptyRow(
                filterPaidBy === "all" ? DEFAULT_PAID_BY : filterPaidBy,
                filterMonth === "all" ? "" : filterMonth,
                filterProperty === "all" ? "" : filterProperty,
              ),
              ...prev,
            ]);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand p-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover sm:px-4"
        >
          <PlusIcon className="h-5 w-5" aria-hidden />
          <span className="sr-only sm:not-sr-only">{t.addRow}</span>
        </button>

        {hasSelection && (
          <button
            type="button"
            onClick={applyAccounted}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              unaccountMode
                ? "border border-line bg-surface text-foreground hover:bg-surface-muted"
                : "bg-green-600 text-white hover:bg-green-700 dark:bg-sky-400 dark:text-sky-950 dark:hover:bg-sky-300"
            }`}
          >
            {unaccountMode ? (
              <XCircleIcon className="h-5 w-5" aria-hidden />
            ) : (
              <CheckCircleIcon className="h-5 w-5" aria-hidden />
            )}
            {unaccountMode
              ? t.unaccountSelected(selectedRows.length)
              : t.accountSelected(selectedRows.length)}
          </button>
        )}

        {hasSelection && (
          <button
            type="button"
            onClick={() => setRowsToDelete(selectedRows)}
            className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <TrashIcon className="h-5 w-5" aria-hidden />
            {t.deleteSelected(selectedRows.length)}
          </button>
        )}

        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-label={t.filterBy}
          title={t.filterBy}
          className={`relative ${hasSelection ? "" : "ml-auto"} inline-flex cursor-pointer items-center rounded-xl border border-line p-2.5 text-foreground transition hover:bg-surface-muted sm:hidden ${
            filtersOpen ? "bg-brand-soft" : "bg-surface"
          }`}
        >
          <FunnelIcon className="h-5 w-5" aria-hidden />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-brand-contrast">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div
          className={`${filtersOpen ? "grid" : "hidden"} w-full grid-cols-2 gap-3 ${hasSelection ? "" : "sm:ml-auto"} sm:flex sm:w-auto sm:flex-wrap sm:items-center`}
        >
          <span className="hidden font-semibold text-foreground sm:inline">
            {t.filterBy}
          </span>
          <select
            aria-label={t.colProperty}
            value={filterProperty}
            onChange={(e) => setFilterProperty(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">{t.allProperties}</option>
            {propertyOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            aria-label={t.colPaidBy}
            value={filterPaidBy}
            onChange={(e) => setFilterPaidBy(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">{t.allPayers}</option>
            {paidByOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            aria-label={t.colMonth}
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">{t.allMonths}</option>
            {monthOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            aria-label={t.dashYear}
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">{t.allYears}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand-soft sm:col-span-1"
            >
              <XMarkIcon className="h-4 w-4" aria-hidden />
              {t.clearFilters}
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto rounded-2xl border border-line shadow-card">
        <table className="w-full min-w-6xl table-fixed border-collapse bg-surface">
          <colgroup>
            <col className="w-[4%]" />
            <col className="w-[12%]" />
            <col className="w-[9%]" />
            <col className="w-[19%]" />
            <col className="w-[15%]" />
            <col className="w-[15%]" />
            <col className="w-[10%]" />
            <col className="w-[12%]" />
            <col className="w-[4%]" />
          </colgroup>
          <thead className="bg-surface-muted text-foreground">
            <tr>
              <th className="border border-line px-2 py-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  aria-label={t.selectAll}
                  onChange={(e) => toggleSelectAll(e.target.checked)}
                  className="h-4 w-4 cursor-pointer align-middle"
                />
              </th>
              <th className={headClass}>{t.colDate}</th>
              <th className={headClass}>{t.colMonth}</th>
              <th className={headClass}>{t.colDescription}</th>
              <th className={headClass}>{t.colCategory}</th>
              <th className={headClass}>{t.colProperty}</th>
              <th className={`${headClass} text-right`}>{t.colAmount}</th>
              <th className={headClass}>{t.colPaidBy}</th>
              <th className="border border-line px-2 py-2">
                <span className="sr-only">{t.colActions}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeletonRows cols={9} bordered />
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-4 text-center text-muted">
                  {t.noExpenses}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr
                  key={row.id}
                  onBlur={(e) => handleRowBlur(e, row)}
                  className={
                    row.accounted
                      ? "bg-green-100 dark:bg-sky-400/20"
                      : selectedIds.has(row.id)
                        ? "bg-brand-soft"
                        : ""
                  }
                >
                  <td className="border border-line text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(row.id)}
                      aria-label={t.selectRow}
                      onChange={(e) => toggleSelected(row.id, e.target.checked)}
                      className="h-4 w-4 cursor-pointer align-middle"
                    />
                  </td>
                  {dateCell(row)}
                  {selectCell(row, "month", monthOptions)}
                  {textCell(row, "description")}
                  {selectCell(row, "category", categoryOptions)}
                  {selectCell(row, "property", propertyOptions)}
                  {textCell(row, "amount", {
                    decimal: true,
                    suffix: "€",
                    className: numberInput,
                  })}
                  {selectCell(row, "paidBy", paidByOptions, false)}
                  <td className="border border-line text-center">
                    <DeleteButton
                      onClick={() => requestDelete(row)}
                      label={t.deleteRowAria}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={rowToDelete !== null}
        title={t.deleteRowTitle}
        message={
          <>
            {t.deleteRowConfirm}
            <p className="block">{t.deleteWarning}</p>
          </>
        }
        confirmLabel={deleting ? t.deleting : t.deleteButton}
        cancelLabel={t.cancel}
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDeleteModal}
      />

      <ConfirmModal
        open={rowsToDelete !== null}
        title={t.deleteSelectedTitle}
        message={
          <>
            {t.deleteSelectedConfirm(rowsToDelete?.length ?? 0)}
            <p className="block">{t.deleteWarning}</p>
          </>
        }
        confirmLabel={deleting ? t.deleting : t.deleteButton}
        cancelLabel={t.cancel}
        loading={deleting}
        error={deleteError}
        onConfirm={confirmBulkDelete}
        onCancel={closeBulkDeleteModal}
      />
    </div>
  );
}
