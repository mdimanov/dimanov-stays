"use client";

import BrandHeader from "@/components/BrandHeader";
import AccessCodeModal from "@/components/AccessCodeModal";
import ConfirmModal from "@/components/ConfirmModal";
import { TrashIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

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

const MAX_ATTEMPTS = 3;

export default function GuestsPage() {
  const router = useRouter();
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [filterApartment, setFilterApartment] = useState<string>("all");
  const [guestToDelete, setGuestToDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // The server checks the code; the guest list is only requested after it passes
  const verifyCode = async (code: string) => {
    setVerifying(true);
    setCodeError(null);
    try {
      const res = await fetch("/api/guests", {
        headers: { "x-access-code": code },
      });

      if (res.status === 401) {
        const used = attempts + 1;
        setAttempts(used);

        if (used >= MAX_ATTEMPTS) {
          setCodeError("Грешен код. Пренасочване към началната страница...");
          router.replace("/");
        } else {
          setCodeError(`Грешен код. Оставащи опити: ${MAX_ATTEMPTS - used}`);
        }
        return;
      }

      if (!res.ok) throw new Error("Failed to load guests");

      setGuests(await res.json());
      setAccessCode(code);
    } catch (err) {
      console.error(err);
      setCodeError("Възникна грешка. Опитайте отново.");
    } finally {
      setVerifying(false);
    }
  };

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
        { method: "DELETE", headers: { "x-access-code": accessCode ?? "" } },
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

  if (accessCode === null) {
    return (
      <>
        <BrandHeader />
        <AccessCodeModal
          open
          title="Въведете код за достъп"
          message="Страницата е защитена. Въведете 4-цифрения код, за да видите списъка с гости."
          submitLabel="Потвърди"
          cancelLabel="Към началото"
          loading={verifying || attempts >= MAX_ATTEMPTS}
          error={codeError}
          onSubmit={verifyCode}
          onCancel={() => router.replace("/")}
        />
      </>
    );
  }

  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-background p-4 sm:p-6">
        <h1 className="text-3xl font-extrabold tracking-tight mb-6 text-foreground text-center">
          Списък с гости
        </h1>

        {/* Filter */}
        <div className="mx-auto mb-4 flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <label className="font-semibold text-foreground">Покажи:</label>
          <select
            value={filterApartment}
            onChange={(e) => setFilterApartment(e.target.value)}
            className="w-full min-w-0 border border-line rounded-xl p-2.5 bg-surface text-foreground sm:w-auto focus:outline-none focus:border-foreground focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">Всички</option>
            <option value="delux">Апартамент Диманов 1 Delux</option>
            <option value="downtown">Апартамент Диманов 2 Downtown</option>
          </select>
        </div>

        {/* Table */}
        <div className="relative mx-auto w-full max-w-6xl overflow-x-auto rounded-2xl border border-line shadow-card">
          <table className="min-w-full whitespace-nowrap bg-surface">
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
