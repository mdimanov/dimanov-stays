"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Welcome from "@/components/Welcome";
import CitizenshipSelect from "@/components/CitizenshipSelect";
import BrandHeader from "@/components/BrandHeader";
import GuestNumberSelect from "@/components/GuestsNumberSelect";
import GuestForm from "@/components/GuestForm";
import { useLang } from "./context/LangContext";
import { useApartment } from "./context/ApartmentContext";

export default function Home() {
  const searchParams = useSearchParams();
  const { lang, setLang } = useLang();
  const { apartment, setApartment } = useApartment();

  const initialGuests = parseInt(searchParams.get("guests") || "1", 10);
  const [selectedGuests, setSelectedGuests] = useState(
    initialGuests >= 1 && initialGuests <= 4 ? initialGuests : 1,
  );

  const [currentGuestIndex, setCurrentGuestIndex] = useState(1);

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
          <Welcome
            lang={lang}
            apartment={apartment}
            setApartment={setApartment}
          />
          <CitizenshipSelect lang={lang} setLang={setLang} />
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
          />
        </div>
      </main>
    </>
  );
}
