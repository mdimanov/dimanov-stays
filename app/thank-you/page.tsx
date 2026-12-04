"use client";
import { useLang } from "../context/LangContext";
import BrandHeader from "@/components/BrandHeader";
import { CheckIcon } from "@heroicons/react/24/solid";

export default function ThankYouPage() {
  const { lang } = useLang();

  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-background p-6">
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
              ? "Оценяваме съдействието ви! Така всичко върви гладко и приятно. 🏡"
              : "We appreciate your help! This keeps everything running smoothly and enjoyable. 🏡"}
          </p>

          <p className="text-muted leading-relaxed">
            {lang === "bg"
              ? "Желаем Ви чудесен престой и много щастливи моменти по време на Вашето време в красивия Бургас 🌊☀️"
              : "We wish you a wonderful stay and many happy moments during your time in beautiful Burgas 🌊☀️"}
          </p>
        </div>
      </main>
    </>
  );
}
