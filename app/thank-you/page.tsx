"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../context/LangContext";
import { useApartment } from "../context/ApartmentContext";
import { type CheckinSection, mapsDirectionsUrl } from "@/lib/checkin";
import BrandHeader from "@/components/BrandHeader";
import RichText from "@/components/RichText";
import { CheckIcon, MapPinIcon } from "@heroicons/react/24/solid";

export default function ThankYouPage() {
  const { lang } = useLang();
  const { apartment } = useApartment();
  const searchParams = useSearchParams();
  const emailSent = searchParams.get("emailSent");
  const [sections, setSections] = useState<CheckinSection[]>([]);
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ apartment, lang });

    fetch(`/api/checkin?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.sections)) setSections(data.sections);
        if (typeof data.address === "string") setAddress(data.address);
        if (typeof data.location === "string") setLocation(data.location);
      })
      .catch(() => {
        // The thank-you message is still shown without the check-in details
      });

    return () => controller.abort();
  }, [apartment, lang]);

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

          {(sections.length > 0 || address || location) && (
            <section className="mt-8 border-t border-line pt-6 text-left">
              <h2 className="text-2xl font-bold text-foreground">
                {lang === "bg"
                  ? "Информация за настаняване"
                  : "Check-in information"}
              </h2>
              {emailSent === "1" && (
                <p className="mt-1 text-sm text-muted">
                  {lang === "bg"
                    ? "Изпратихме я и на Вашия имейл."
                    : "We have also sent it to your email."}
                </p>
              )}
              {emailSent === "0" && (
                <p className="mt-1 text-sm text-muted">
                  {lang === "bg"
                    ? "Не успяхме да изпратим имейл – моля, запазете тази информация."
                    : "We could not send the email – please keep this information."}
                </p>
              )}

              <ul className="mt-4 flex flex-col gap-3">
                {(address || location) && (
                  <li className="rounded-xl border border-line bg-brand-soft p-4">
                    {address && (
                      <>
                        <h3 className="mb-1 font-semibold text-foreground">
                          {lang === "bg" ? "Адрес" : "Address"}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted">
                          {address}
                        </p>
                      </>
                    )}
                    {location && (
                      <a
                        href={mapsDirectionsUrl(location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover ${address ? "mt-3" : ""}`}
                      >
                        <MapPinIcon className="h-5 w-5" aria-hidden />
                        {lang === "bg"
                          ? "Навигация в Google Maps"
                          : "Get directions in Google Maps"}
                      </a>
                    )}
                  </li>
                )}
                {sections.map((section, index) => (
                  <li
                    key={index}
                    className="rounded-xl border border-line bg-brand-soft p-4"
                  >
                    {section.title && (
                      <h3 className="mb-1 font-semibold text-foreground">
                        {section.title}
                      </h3>
                    )}
                    {section.text && (
                      <RichText
                        text={section.text}
                        className="text-sm leading-relaxed text-muted"
                      />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
