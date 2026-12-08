"use client";

import { FormEvent, useEffect, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useAdminT } from "@/app/admin/translations";
import DatePicker from "@/components/DatePicker";
import { isValidDate } from "@/lib/bookings";
import {
  BULGARIAN,
  GUEST_APARTMENTS,
  GUEST_SEXES,
  type Guest,
} from "@/lib/guests";

type Props = {
  guest: Guest | null; // null = a new guest
  defaultApartment: string;
  newId: () => string;
  accessCode: string;
  onSaved: (guest: Guest) => void;
  onClose: () => void;
};

const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-foreground scheme-light focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none dark:scheme-dark";
const labelClass = "mb-1 block text-sm font-semibold text-foreground";

export default function GuestFormModal({
  guest,
  defaultApartment,
  newId,
  accessCode,
  onSaved,
  onClose,
}: Props) {
  const t = useAdminT();
  const [fullName, setFullName] = useState(guest?.fullName ?? "");
  const [idNumber, setIdNumber] = useState(guest?.idNumber ?? "");
  const [egn, setEgn] = useState(guest?.egn ?? "");
  const [citizenship, setCitizenship] = useState(
    guest?.citizenship ?? BULGARIAN,
  );
  const [birthDate, setBirthDate] = useState(guest?.birthDate ?? "");
  const [sex, setSex] = useState(guest?.sex ?? "");
  const [apartment, setApartment] = useState(
    guest?.apartment ?? defaultApartment,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, saving]);

  const isBulgarian = citizenship.trim() === BULGARIAN;

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    if (
      !fullName.trim() ||
      !idNumber.trim() ||
      !citizenship.trim() ||
      (isBulgarian && !egn.trim()) ||
      !isValidDate(birthDate) ||
      !sex ||
      !apartment
    ) {
      setError(t.guestErrRequired);
      return;
    }

    const next: Guest = {
      id: guest?.id ?? newId(),
      fullName: fullName.trim(),
      idNumber: idNumber.trim(),
      egn: egn.trim(),
      citizenship: citizenship.trim(),
      birthDate,
      sex,
      apartment,
      createdAt: guest?.createdAt ?? "",
    };

    setSaving(true);
    setError(null);
    try {
      const { id, createdAt: _createdAt, ...payload } = next;
      void _createdAt;
      const res = await fetch(`/api/guests?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-access-code": accessCode,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");

      const saved: { createdAt: string } = await res.json();
      onSaved({ ...next, createdAt: saved.createdAt });
    } catch (err) {
      console.error(err);
      setError(t.saveFailed);
      setSaving(false);
    }
  };

  const apartmentLabel = (key: string) =>
    key === "delux" ? t.propDelux : t.propDowntown;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 backdrop-blur-sm sm:p-6"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-form-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-lg rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-8"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2
            id="guest-form-title"
            className="text-xl font-semibold text-foreground"
          >
            {guest ? t.guestEdit : t.guestAdd}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t.cancel}
            className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-surface-muted hover:text-foreground"
          >
            <XMarkIcon className="h-6 w-6" aria-hidden />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="guest-name" className={labelClass}>
              {t.colName}
            </label>
            <input
              id="guest-name"
              type="text"
              maxLength={100}
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="guest-document" className={labelClass}>
              {t.colDocument}
            </label>
            <input
              id="guest-document"
              type="text"
              maxLength={50}
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="guest-citizenship" className={labelClass}>
              {t.colCitizenship}
            </label>
            <input
              id="guest-citizenship"
              type="text"
              maxLength={100}
              value={citizenship}
              onChange={(e) => setCitizenship(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="guest-egn" className={labelClass}>
              {t.colEgn}
              {!isBulgarian && (
                <span className="ml-1 font-normal text-muted">(—)</span>
              )}
            </label>
            <input
              id="guest-egn"
              type="text"
              maxLength={20}
              value={egn}
              onChange={(e) => setEgn(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="guest-birth" className={labelClass}>
              {t.colBirthDate}
            </label>
            <DatePicker
              id="guest-birth"
              value={birthDate}
              onChange={setBirthDate}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="guest-sex" className={labelClass}>
              {t.colSex}
            </label>
            <select
              id="guest-sex"
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" />
              {GUEST_SEXES.map((s) => (
                <option key={s} value={s}>
                  {s === "male" ? t.male : t.female}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="guest-apartment" className={labelClass}>
              {t.colApartment}
            </label>
            <select
              id="guest-apartment"
              value={apartment}
              onChange={(e) => setApartment(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" />
              {GUEST_APARTMENTS.map((key) => (
                <option key={key} value={key}>
                  {apartmentLabel(key)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="cursor-pointer rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? t.bookingSaving : t.bookingSave}
          </button>
        </div>
      </form>
    </div>
  );
}
