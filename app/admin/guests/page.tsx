"use client";

import ConfirmModal from "@/components/ConfirmModal";
import { TableSkeletonRows } from "@/components/AdminSkeletons";
import DeleteButton from "@/components/DeleteButton";
import GuestFormModal from "@/components/GuestFormModal";
import {
  CheckCircleIcon,
  FunnelIcon,
  PencilSquareIcon,
  PlusIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { useCallback, useEffect, useState } from "react";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import { useAdminT } from "@/app/admin/translations";
import type { Guest } from "@/lib/guests";

// crypto.randomUUID is unavailable on plain-http LAN addresses
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

const filterSelectClass =
  "cursor-pointer rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-foreground focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none";

export default function GuestsPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [filterApartment, setFilterApartment] = useState<string>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  // "new" opens an empty form, a guest opens it for editing
  const [editing, setEditing] = useState<Guest | "new" | null>(null);
  const [guestToDelete, setGuestToDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadGuests = async () => {
      try {
        const res = await fetch("/api/guests", {
          headers: { "x-access-code": accessCode },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load guests");

        setGuests(await res.json());
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadGuests();
    return () => controller.abort();
  }, [accessCode]);

  // Filter guests based on selected apartment
  const filteredGuests =
    filterApartment === "all"
      ? guests
      : guests.filter((g) => g.apartment === filterApartment);

  // Only guests that are visible count as selected
  const selectedGuests = filteredGuests.filter((g) => selectedIds.has(g.id));
  const hasSelection = selectedGuests.length > 0;
  const unregisterMode =
    hasSelection && selectedGuests.every((g) => g.registered);
  const allSelected =
    filteredGuests.length > 0 &&
    selectedGuests.length === filteredGuests.length;

  const toggleSelected = (id: string, checked: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggleSelectAll = (checked: boolean) =>
    setSelectedIds(
      checked ? new Set(filteredGuests.map((g) => g.id)) : new Set(),
    );

  // Registers the selected guests, or removes the mark when all of them already have it
  const applyRegistered = async () => {
    const registered = !unregisterMode;
    const previous = new Map(selectedGuests.map((g) => [g.id, !!g.registered]));
    const ids = [...previous.keys()];

    // Show the change right away and roll it back if saving fails
    setGuests((prev) =>
      prev.map((g) => (previous.has(g.id) ? { ...g, registered } : g)),
    );
    setSelectedIds(new Set());

    try {
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-access-code": accessCode,
        },
        body: JSON.stringify({ ids, registered }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaveFailed(false);
    } catch (err) {
      console.error(err);
      setGuests((prev) =>
        prev.map((g) =>
          previous.has(g.id) ? { ...g, registered: previous.get(g.id) } : g,
        ),
      );
      setSaveFailed(true);
    }
  };

  const closeForm = useCallback(() => setEditing(null), []);

  const handleSaved = (saved: Guest) => {
    setGuests((prev) => {
      const exists = prev.some((g) => g.id === saved.id);
      return exists
        ? prev.map((g) => (g.id === saved.id ? { ...g, ...saved } : g))
        : [saved, ...prev]; // newest first, like the server order
    });
    setEditing(null);
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setGuestToDelete(null);
    setDeleteError(null);
  }, [deleting]);

  const confirmDelete = async () => {
    if (!guestToDelete) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(
        `/api/guests?id=${encodeURIComponent(guestToDelete.id)}`,
        { method: "DELETE", headers: { "x-access-code": accessCode } },
      );
      if (!res.ok) throw new Error("Delete failed");
      setGuests((prev) => prev.filter((g) => g.id !== guestToDelete.id));
      setGuestToDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError(t.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="mb-6 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {t.guestsTitle}
        </h1>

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
            onClick={() => setEditing("new")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand p-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover min-[400px]:px-4"
          >
            <PlusIcon className="h-5 w-5" aria-hidden />
            <span className="sr-only min-[400px]:not-sr-only">
              {t.guestAdd}
            </span>
          </button>

          {hasSelection && (
            <button
              type="button"
              onClick={applyRegistered}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                unregisterMode
                  ? "border border-line bg-surface text-foreground hover:bg-surface-muted"
                  : "bg-green-600 text-white hover:bg-green-700"
              }`}
            >
              {unregisterMode ? (
                <XCircleIcon className="h-5 w-5" aria-hidden />
              ) : (
                <CheckCircleIcon className="h-5 w-5" aria-hidden />
              )}
              {unregisterMode
                ? t.guestUnregisterSelected(selectedGuests.length)
                : t.guestRegisterSelected(selectedGuests.length)}
            </button>
          )}

          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-label={t.filterBy}
            title={t.filterBy}
            className={`relative ml-auto inline-flex cursor-pointer items-center rounded-xl border border-line p-2.5 text-foreground transition hover:bg-surface-muted sm:hidden ${
              filtersOpen ? "bg-brand-soft" : "bg-surface"
            }`}
          >
            <FunnelIcon className="h-5 w-5" aria-hidden />
            {filterApartment !== "all" && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-brand-contrast">
                1
              </span>
            )}
          </button>

          <div
            className={`${filtersOpen ? "grid" : "hidden"} w-full grid-cols-1 gap-3 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:items-center`}
          >
            <span className="hidden font-semibold text-foreground sm:inline">
              {t.filterBy}
            </span>
            <select
              aria-label={t.colApartment}
              value={filterApartment}
              onChange={(e) => setFilterApartment(e.target.value)}
              className={filterSelectClass}
            >
              <option value="all">{t.allProperties}</option>
              <option value="delux">{t.propDelux}</option>
              <option value="downtown">{t.propDowntown}</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="relative w-full overflow-x-auto rounded-2xl border border-line shadow-card">
          <table className="w-full min-w-5xl table-fixed bg-surface text-sm [&_td]:truncate [&_th]:truncate">
            <colgroup>
              <col className="w-[4%]" />
              <col className="w-[17%]" />
              <col className="w-[10%]" />
              <col className="w-[11%]" />
              <col className="w-[10%]" />
              <col className="w-[6%]" />
              <col className="w-[11%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[11%]" />
            </colgroup>
            <thead className="bg-surface-muted text-foreground">
              <tr>
                <th className="px-2 py-2">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    aria-label={t.selectAll}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="h-4 w-4 cursor-pointer align-middle"
                  />
                </th>
                <th className="px-4 py-2 text-left">{t.colName}</th>
                <th className="px-4 py-2">{t.colEgn}</th>
                <th className="px-4 py-2">{t.colDocument}</th>
                <th className="px-4 py-2">{t.colBirthDate}</th>
                <th className="px-4 py-2">{t.colSex}</th>
                <th className="px-4 py-2">{t.colCitizenship}</th>
                <th className="px-4 py-2">{t.colApartment}</th>
                <th className="px-4 py-2">{t.colAdded}</th>
                <th className="px-4 py-2">
                  <span className="sr-only">{t.colActions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeletonRows cols={10} />
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center p-4 text-muted">
                    {t.noGuests}
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr
                    key={guest.id}
                    className={`h-9 border-t border-line transition [&>td]:py-0 ${
                      guest.registered
                        ? "bg-green-100 dark:bg-green-900/30"
                        : selectedIds.has(guest.id)
                          ? "bg-brand-soft"
                          : "hover:bg-brand-soft"
                    }`}
                  >
                    <td className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(guest.id)}
                        aria-label={t.selectRow}
                        onChange={(e) =>
                          toggleSelected(guest.id, e.target.checked)
                        }
                        className="h-4 w-4 cursor-pointer align-middle"
                      />
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white">
                      {guest.fullName}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.egn || "-"}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.idNumber || "-"}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {new Date(guest.birthDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.sex === "male"
                        ? t.male
                        : guest.sex === "female"
                          ? t.female
                          : "-"}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.citizenship}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.apartment
                        ? guest.apartment.charAt(0).toUpperCase() +
                          guest.apartment.slice(1)
                        : "-"}
                    </td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white text-center">
                      {guest.createdAt
                        ? new Date(guest.createdAt).toLocaleDateString("en-GB")
                        : "-"}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => setEditing(guest)}
                          aria-label={t.guestEditAria(guest.fullName)}
                          title={t.guestEditAria(guest.fullName)}
                          className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-brand-soft hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                        >
                          <PencilSquareIcon className="h-5 w-5" aria-hidden />
                        </button>
                        <DeleteButton
                          onClick={() => setGuestToDelete(guest)}
                          label={t.deleteAria(guest.fullName)}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing !== null && (
        <GuestFormModal
          key={editing === "new" ? "new" : editing.id}
          guest={editing === "new" ? null : editing}
          defaultApartment={filterApartment === "all" ? "" : filterApartment}
          newId={newId}
          accessCode={accessCode}
          onSaved={handleSaved}
          onClose={closeForm}
        />
      )}

      <ConfirmModal
        open={guestToDelete !== null}
        title={t.deleteTitle}
        message={
          <>
            {t.deleteConfirm}{" "}
            <strong className="font-semibold text-foreground">
              {guestToDelete?.fullName ?? ""}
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
    </>
  );
}
