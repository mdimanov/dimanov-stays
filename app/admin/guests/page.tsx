"use client";

import ConfirmModal from "@/components/ConfirmModal";
import { TrashIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useState } from "react";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import { useAdminT } from "@/app/admin/translations";

type Guest = {
  id: string;
  fullName: string;
  egn?: string;
  idNumber?: string;
  birthDate: string;
  sex: string;
  citizenship: string;
  apartment: string;
  createdAt: string;
};

export default function GuestsPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [filterApartment, setFilterApartment] = useState<string>("all");
  const [guestToDelete, setGuestToDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-foreground">
          {t.guestsTitle}
        </h1>

        {loadFailed && (
          <p role="alert" className="mb-4 text-center text-sm text-red-600">
            {t.genericError}
          </p>
        )}

        {/* Filter */}
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <label className="font-semibold text-foreground">{t.show}</label>
          <select
            value={filterApartment}
            onChange={(e) => setFilterApartment(e.target.value)}
            className="w-full min-w-0 border border-line rounded-xl p-2.5 bg-surface text-foreground sm:w-auto focus:outline-none focus:border-foreground focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">{t.all}</option>
            <option value="delux">{t.apartmentDelux}</option>
            <option value="downtown">{t.apartmentDowntown}</option>
          </select>
        </div>

        {/* Table */}
        <div className="relative w-full overflow-x-auto rounded-2xl border border-line shadow-card">
          <table className="w-full min-w-5xl table-fixed bg-surface [&_td]:truncate [&_th]:truncate">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[11%]" />
              <col className="w-[12%]" />
              <col className="w-[11%]" />
              <col className="w-[7%]" />
              <col className="w-[12%]" />
              <col className="w-[11%]" />
              <col className="w-[11%]" />
              <col className="w-[7%]" />
            </colgroup>
            <thead className="bg-surface-muted text-foreground">
              <tr>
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
                <tr>
                  <td colSpan={9} className="text-center p-4 text-muted">
                    {t.loading}
                  </td>
                </tr>
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center p-4 text-muted">
                    {t.noGuests}
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr
                    key={guest.id}
                    className="border-t border-line hover:bg-brand-soft transition"
                  >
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
                      <button
                        onClick={() => setGuestToDelete(guest)}
                        aria-label={t.deleteAria(guest.fullName)}
                        className="cursor-pointer rounded-full p-2 text-muted transition hover:bg-brand-soft hover:text-brand"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
