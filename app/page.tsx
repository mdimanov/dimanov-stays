"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Welcome from "@/components/Welcome";
import BrandHeader from "@/components/BrandHeader";
import GuestNumberSelect from "@/components/GuestsNumberSelect";
import GuestForm from "@/components/GuestForm";
import CheckinDetails from "@/components/CheckinDetails";
import { CheckIcon } from "@heroicons/react/24/solid";
import { useRegistered } from "@/lib/registered";
import { useLang } from "./context/LangContext";
import { useApartment } from "./context/ApartmentContext";

export default function Home() {
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const { apartment, setApartment } = useApartment();
  const registered = useRegistered(apartment);

  const initialGuests = parseInt(searchParams.get("guests") || "1", 10);
  const [selectedGuests, setSelectedGuests] = useState(
    initialGuests >= 1 && initialGuests <= 4 ? initialGuests : 1,
  );

  const [currentGuestIndex, setCurrentGuestIndex] = useState(1);
  const [email, setEmail] = useState("");

  const handleNext = () => {
    if (currentGuestIndex < selectedGuests) {
      setCurrentGuestIndex((prev) => prev + 1);
    } else {
      // All guests submitted, redirect handled inside GuestForm
    }
  };

  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] bg-background text-foreground transition-colors flex flex-col items-center justify-center gap-8 p-4 sm:py-10">
        <div className="w-full flex flex-col gap-6 max-w-lg rounded-2xl border border-line bg-surface px-6 py-8 shadow-card transition-colors">
          {registered ? (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand text-brand-contrast shadow-brand">
                <CheckIcon className="h-9 w-9" />
              </div>
              <h1 className="mb-2 text-4xl font-extrabold tracking-tight text-foreground">
                {lang === "bg" ? "Благодарим Ви!" : "Thank you!"}
              </h1>
              <p className="mb-4 text-lg text-muted">
                {lang === "bg"
                  ? "Информацията беше успешно изпратена."
                  : "Information submitted successfully."}
              </p>
              <p className="my-5 mb-6 text-xl font-medium text-foreground">
                {lang === "bg"
                  ? "Оценяваме съдействието ви! Така всичко върви гладко и приятно."
                  : "We appreciate your help! This keeps everything running smoothly and enjoyable."}
              </p>
              <p className="leading-relaxed text-muted">
                {lang === "bg"
                  ? "Желаем Ви чудесен престой и много щастливи моменти по време на Вашето време в красивия Бургас 🌊☀️"
                  : "We wish you a wonderful stay and many happy moments during your time in beautiful Burgas 🌊☀️"}
              </p>
              <CheckinDetails
                lang={lang}
                apartment={apartment}
                emailSent={searchParams.get("emailSent")}
                className="mt-8 border-t border-line pt-6"
              />
            </div>
          ) : (
            <>
              <Welcome
                lang={lang}
                apartment={apartment}
                setApartment={setApartment}
              />
              <GuestNumberSelect
                lang={lang}
                selectedGuests={selectedGuests}
                setSelectedGuests={setSelectedGuests}
              />
              <GuestForm
                lang={lang}
                apartment={apartment}
                setCurrentGuestIndex={setCurrentGuestIndex}
                currentGuestIndex={currentGuestIndex}
                totalGuests={selectedGuests}
                onNext={handleNext} // This will increment the guest index
                email={email}
                setEmail={setEmail}
              />
            </>
          )}
        </div>
      </main>
    </>
  );
}
