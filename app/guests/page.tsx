"use client";

import BrandHeader from "@/components/BrandHeader";
import ConfirmModal from "@/components/ConfirmModal";
import { TrashIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useState } from "react";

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
  const [guests, setGuests] = useState<Guest[]>([]);
  const [filterApartment, setFilterApartment] = useState<string>("all");
  const [guestToDelete, setGuestToDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/guests")
      .then((res) => res.json())
      .then(setGuests)
      .catch(console.error);
  }, []);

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
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Delete failed");
      setGuests((prev) => prev.filter((g) => g.id !== guestToDelete.id));
      setGuestToDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError("Неуспешно изтриване. Опитайте отново.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] p-6 bg-background">
        <h1 className="text-3xl font-extrabold tracking-tight mb-6 text-foreground text-center">
          Списък с гости
        </h1>

        {/* Filter */}
        <div className="max-w-6xl mx-auto mb-4 flex gap-4 items-center">
          <label className="font-semibold text-foreground">Покажи:</label>
          <select
            value={filterApartment}
            onChange={(e) => setFilterApartment(e.target.value)}
            className="border border-line rounded-xl p-2.5 bg-surface text-foreground focus:outline-none focus:border-foreground focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">Всички</option>
            <option value="delux">Апартамент Диманов 1 Delux</option>
            <option value="downtown">Апартамент Диманов 2 Downtown</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto max-w-6xl shadow-card mx-auto rounded-2xl border border-line">
          <table className="min-w-full bg-surface overflow-hidden">
            <thead className="bg-surface-muted text-foreground">
              <tr>
                <th className="px-4 py-2 text-left">Име</th>
                <th className="px-4 py-2">ЕГН</th>
                <th className="px-4 py-2">Документ №</th>
                <th className="px-4 py-2">Роден на</th>
                <th className="px-4 py-2">Пол</th>
                <th className="px-4 py-2">Гражданство</th>
                <th className="px-4 py-2">Апартамент</th>
                <th className="px-4 py-2">Добавен на</th>
                <th className="px-4 py-2">
                  <span className="sr-only">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center p-4 text-muted">
                    Не са открити гости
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
                        ? "Мъж"
                        : guest.sex === "female"
                          ? "Жена"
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
                        aria-label={`Изтрий ${guest.fullName}`}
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
      </main>

      <ConfirmModal
        open={guestToDelete !== null}
        title="Изтриване на гост"
        message={
          <>
            Сигурни ли сте, че искате да изтриете{" "}
            <strong className="font-semibold text-foreground">
              {guestToDelete?.fullName ?? ""}
            </strong>
            ?<p className="block">Това действие не може да бъде отменено.</p>
          </>
        }
        confirmLabel={deleting ? "Изтриване..." : "Изтрий"}
        cancelLabel="Отказ"
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDeleteModal}
      />
    </>
  );
}
