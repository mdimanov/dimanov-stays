"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@heroicons/react/24/solid";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import { useAdminT } from "@/app/admin/translations";
import { CheckinSkeleton } from "@/components/AdminSkeletons";
import { Apartment, type Lang } from "@/app/types";
import { CHECKIN_TEXT_MAX, type CheckinInfo } from "@/lib/checkin";

const APARTMENTS = Object.values(Apartment);
const LANGS: Lang[] = ["bg", "en"];

type AllInfo = Partial<Record<Apartment, CheckinInfo>>;

// Each apartment and language has one text, stored as a single untitled section
const getText = (info: CheckinInfo | undefined, lang: Lang) =>
  info?.[lang][0]?.text ?? "";

export default function CheckinPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const [apartment, setApartment] = useState<Apartment>(Apartment.Delux);
  const [lang, setLang] = useState<Lang>("bg");
  const [info, setInfo] = useState<AllInfo>({});
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const results = await Promise.all(
          APARTMENTS.map(async (key) => {
            const res = await fetch(`/api/checkin-info?apartment=${key}`, {
              headers: { "x-access-code": accessCode },
              signal: controller.signal,
            });
            if (!res.ok) throw new Error("Failed to load check-in info");
            return [key, (await res.json()) as CheckinInfo] as const;
          }),
        );
        setInfo(Object.fromEntries(results));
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

  useEffect(() => {
    if (!savedOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSavedOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [savedOpen]);

  const text = getText(info[apartment], lang);

  const updateText = (value: string) => {
    setSaveFailed(false);
    setInfo((prev) => {
      const current = prev[apartment] ?? { bg: [], en: [] };
      return {
        ...prev,
        [apartment]: { ...current, [lang]: [{ title: "", text: value }] },
      };
    });
  };

  const save = async () => {
    const current = info[apartment];
    if (!current) return;

    setSaving(true);
    setSaveFailed(false);
    try {
      const res = await fetch(`/api/checkin-info?apartment=${apartment}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-access-code": accessCode,
        },
        body: JSON.stringify(current),
      });
      if (!res.ok) throw new Error("Save failed");

      // The server drops empty texts, so show what was really stored
      const saved = (await res.json()) as CheckinInfo;
      setInfo((prev) => ({ ...prev, [apartment]: saved }));
      setSavedOpen(true);
    } catch (err) {
      console.error(err);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const tabClass = (active: boolean) =>
    `cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${
      active
        ? "bg-brand text-brand-contrast"
        : "border border-line bg-surface text-foreground hover:bg-surface-muted"
    }`;

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {t.checkinTitle}
      </h1>
      <p className="mb-6 text-sm text-muted">{t.checkinHint}</p>

      {loadFailed && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t.genericError}
        </p>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {APARTMENTS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setApartment(key)}
            aria-pressed={apartment === key}
            className={tabClass(apartment === key)}
          >
            {key === Apartment.Delux ? t.propDelux : t.propDowntown}
          </button>
        ))}
      </div>

      <div className="mb-6 flex gap-2">
        {LANGS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setLang(key)}
            aria-pressed={lang === key}
            className={tabClass(lang === key)}
          >
            {key.toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <CheckinSkeleton />
      ) : (
        <>
          <label htmlFor="checkin-text" className="sr-only">
            {t.checkinText}
          </label>
          <textarea
            id="checkin-text"
            value={text}
            rows={14}
            maxLength={CHECKIN_TEXT_MAX}
            onChange={(e) => updateText(e.target.value)}
            className="w-full rounded-2xl border border-line bg-surface p-4 text-sm text-foreground shadow-card placeholder:text-muted focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={save}
              disabled={saving || loadFailed}
              className="inline-flex cursor-pointer items-center rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? t.bookingSaving : t.bookingSave}
            </button>

            {saveFailed && (
              <span role="alert" className="text-sm text-red-600">
                {t.saveFailed}
              </span>
            )}
          </div>
        </>
      )}

      {savedOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm sm:p-6"
          onClick={() => setSavedOpen(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="checkin-saved-title"
            aria-describedby="checkin-saved-message"
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-md rounded-2xl border border-line bg-surface px-5 py-6 text-center shadow-card sm:px-10 sm:py-8"
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand text-brand-contrast shadow-brand">
              <CheckIcon className="h-9 w-9" aria-hidden />
            </div>
            <h2
              id="checkin-saved-title"
              className="text-xl font-semibold text-foreground"
            >
              {t.checkinSavedTitle}
            </h2>
            <p
              id="checkin-saved-message"
              className="mt-3 text-sm text-muted"
            >
              {t.checkinSavedMessage}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => setSavedOpen(false)}
              className="mt-6 w-full cursor-pointer rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover"
            >
              {t.checkinOk}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}