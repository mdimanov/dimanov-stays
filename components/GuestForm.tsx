"use client";

import { Lang, Apartment } from "@/app/types";
import { EMAIL_MAX, EMAIL_PATTERN } from "@/lib/checkin";
import { FormEvent, useState } from "react";
import { ArrowRightIcon, CheckIcon } from "@heroicons/react/24/solid";
import { useRouter } from "next/navigation";
import { markRegistered } from "@/lib/registered";

const inputClass =
  "w-full rounded-xl border border-line bg-brand-soft text-foreground placeholder:text-muted p-3.5 focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none transition";

type GuestFormProps = {
  lang: Lang;
  apartment: Apartment;
  setCurrentGuestIndex: (value: number) => void;
  currentGuestIndex: number;
  totalGuests: number;
  onNext: () => void;
  email: string; // contact email, asked with the first guest
  setEmail: (value: string) => void;
};

export default function GuestForm({
  lang,
  apartment,
  setCurrentGuestIndex,
  currentGuestIndex,
  totalGuests,
  onNext,
  email,
  setEmail,
}: GuestFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  // Validity is tied to the language, because the visible fields differ per language
  const [valid, setValid] = useState({ lang, ok: false });
  const isValid = valid.lang === lang && valid.ok;

  const checkValid = (form: HTMLFormElement) => {
    const isFirstGuest = currentGuestIndex === 1;
    const fields = [
      ...(lang === "bg"
        ? ["fullName", "idNumber", "egn", "birthDate", "sex"]
        : ["fullName", "idNumber", "citizenship", "birthDate", "sex"]),
      ...(isFirstGuest ? ["email"] : []),
    ];
    const data = new FormData(form);
    const filled = fields.every((name) => {
      const value = data.get(name);
      return typeof value === "string" && value.trim() !== "";
    });
    return (
      filled &&
      (!isFirstGuest || EMAIL_PATTERN.test(String(data.get("email")).trim()))
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !checkValid(e.currentTarget)) return;
    setLoading(true);

    const form = e.currentTarget; // save form reference

    const formData = new FormData(form);
    const field = (name: string) => String(formData.get(name) ?? "").trim();
    // The contact email is asked once, with the first guest
    const isFirstGuest = currentGuestIndex === 1;
    const contactEmail = isFirstGuest ? field("email") : email;
    const guest = {
      fullName: field("fullName"),
      egn: field("egn"),
      idNumber: field("idNumber"),
      birthDate: field("birthDate"),
      citizenship: lang === "bg" ? "Българин" : field("citizenship"),
      sex: field("sex"),
      apartment,
      ...(isFirstGuest ? { email: contactEmail } : {}),
    };

    const res = await fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(guest),
    });

    if (res.ok) {
      if (isFirstGuest) setEmail(contactEmail);

      if (currentGuestIndex < totalGuests) {
        onNext(); // go to next guest

        // Only reset if form exists
        if (form) form.reset();
        setValid({ lang, ok: false });
        setLoading(false);
      } else {
        // Last guest: email the check-in information, then show it on the welcome page
        let emailSent = false;
        try {
          const emailRes = await fetch("/api/checkin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: contactEmail, apartment, lang }),
          });
          const result = await emailRes.json().catch(() => null);
          emailSent = emailRes.ok && result?.sent === true;
        } catch (err) {
          console.error(err);
        }

        setCurrentGuestIndex(1); // reset current guest index after submitting the form
        setEmail("");
        const params = new URLSearchParams({
          lang,
          apartment,
          emailSent: emailSent ? "1" : "0",
        });
        router.push(`/?${params.toString()}`);
        markRegistered(apartment);
      }
    } else {
      alert(
        lang === "bg" ? "Неуспешно изпращане" : "Failed to submit guest info",
      );
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onChange={(e) => setValid({ lang, ok: checkValid(e.currentTarget) })}
      className="space-y-4"
    >
      <div>
        <h2 className="text-xl font-semibold">
          {lang === "bg" ? "Адресна карта" : "Personal Information"}
        </h2>
        <p className="mt-0.5 text-sm font-medium text-muted">
          {lang === "bg"
            ? `Гост ${currentGuestIndex} от ${totalGuests}`
            : `Guest ${currentGuestIndex} of ${totalGuests}`}
        </p>
      </div>

      {/* Full Name */}
      <input
        type="text"
        name="fullName"
        placeholder={lang === "bg" ? "Пълно име" : "Full name"}
        required
        className={inputClass}
      />

      {/* ID / Document Number */}
      <input
        type="text"
        name="idNumber"
        placeholder={lang === "bg" ? "Лична карта №" : "Document number"}
        required
        className={inputClass}
      />

      {/* Citizenship input only for foreign */}
      {lang !== "bg" && (
        <input
          type="text"
          name="citizenship"
          placeholder="Citizenship"
          required
          className={inputClass}
        />
      )}

      {/* EGN only for Bulgarian */}
      {lang === "bg" && (
        <input
          type="text"
          name="egn"
          placeholder="ЕГН"
          required
          className={inputClass}
        />
      )}

      {/* Birth date & Sex */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col">
          <label className="font-semibold text-sm mb-1">
            {lang === "bg" ? "Дата на раждане" : "Birth date"}
          </label>
          <input
            type="date"
            name="birthDate"
            required
            className={`${inputClass} dark:scheme-dark`}
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1">
            {lang === "bg" ? "Пол" : "Sex"}
          </label>
          <div className="flex gap-4 h-12.5 items-center">
            <label className="flex font-medium text-sm items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="sex"
                value="male"
                required
                className="accent-brand"
              />
              <span>{lang === "bg" ? "Мъж" : "Male"}</span>
            </label>

            <label className="flex font-medium text-sm items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="sex"
                value="female"
                required
                className="accent-brand"
              />
              <span>{lang === "bg" ? "Жена" : "Female"}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Contact email, asked once with the first guest */}
      {currentGuestIndex === 1 && (
        <div>
          <input
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            maxLength={EMAIL_MAX}
            placeholder={lang === "bg" ? "Имейл" : "Email"}
            aria-label={lang === "bg" ? "Имейл" : "Email"}
            required
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-muted">
            {lang === "bg"
              ? "Моля, въведете реален имейл адрес – информацията за настаняване в апартамента ще бъде изпратена на него."
              : "Please enter a real email address – the check-in information for the apartment will be sent to it."}
          </p>
        </div>
      )}

      {!isValid && (
        <p className="text-center text-xs text-muted">
          {lang === "bg"
            ? "Всички полета са задължителни"
            : "All fields are required"}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !isValid}
        className="flex items-center justify-center gap-2 rounded-xl bg-brand px-8 py-3.5 text-[15px] font-semibold text-brand-contrast shadow-brand transition-all enabled:hover:bg-brand-hover enabled:active:scale-[0.98] enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 w-full"
      >
        {loading
          ? lang === "bg"
            ? "Изпращане..."
            : "Submitting..."
          : currentGuestIndex < totalGuests
            ? lang === "bg"
              ? "Изпрати и продължи"
              : "Submit and Next"
            : lang === "bg"
              ? "Изпрати и завърши"
              : "Submit and Finish"}

        {!loading &&
          (currentGuestIndex < totalGuests ? (
            <ArrowRightIcon className="w-5 h-5" />
          ) : (
            <CheckIcon className="w-5 h-5" />
          ))}
      </button>
    </form>
  );
}
