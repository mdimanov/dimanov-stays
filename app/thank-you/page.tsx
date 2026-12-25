"use client";
import { useSearchParams } from "next/navigation";
import { useLang } from "../context/LangContext";
import { useApartment } from "../context/ApartmentContext";
import BrandHeader from "@/components/BrandHeader";
import CheckinDetails from "@/components/CheckinDetails";
import { CheckIcon } from "@heroicons/react/24/solid";

export default function ThankYouPage() {
  const { lang } = useLang();
  const { apartment } = useApartment();
  const searchParams = useSearchParams();
  const emailSent = searchParams.get("emailSent");

  return (
    <>
      <BrandHeader />
      <main className="flex flex-1 items-center justify-center bg-background p-6">
        <div className="max-w-lg w-full bg-surface border border-line rounded-2xl shadow-card p-10 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand text-brand-contrast shadow-brand">
            <CheckIcon className="h-9 w-9" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight mb-2 text-foreground">
            {lang === "bg" ? "Благодарим Ви!" : "Thank you!"}
          </h1>

          <p className="text-lg text-muted mb-4">
            {lang === "bg"
              ? "Информацията беше успешно изпратена."
              : "Information submitted successfully."}
          </p>

          <p className="text-xl font-medium my-5 text-foreground mb-6">
            {lang === "bg"
              ? "Оценяваме съдействието ви! Така всичко върви гладко и приятно."
              : "We appreciate your help! This keeps everything running smoothly and enjoyable."}
          </p>

          <p className="text-muted leading-relaxed">
            {lang === "bg"
              ? "Желаем Ви чудесен престой и много щастливи моменти по време на Вашето време в красивия Бургас 🌊☀️"
              : "We wish you a wonderful stay and many happy moments during your time in beautiful Burgas 🌊☀️"}
          </p>

          <CheckinDetails
            lang={lang}
            apartment={apartment}
            emailSent={emailSent}
            className="mt-8 border-t border-line pt-6"
          />
        </div>
      </main>
    </>
  );
}
