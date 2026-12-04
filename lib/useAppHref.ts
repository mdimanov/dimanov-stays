"use client";

import { useSearchParams } from "next/navigation";
import { useLang } from "@/app/context/LangContext";
import { useApartment } from "@/app/context/ApartmentContext";

/**
 * Builds an internal link that keeps the guest's language and apartment.
 * Pass `keepGuests` for links to the check-in form, which also uses `guests`.
 */
export function useAppHref() {
  const { lang } = useLang();
  const { apartment } = useApartment();
  const searchParams = useSearchParams();

  return (path: string, keepGuests = false) => {
    const params = new URLSearchParams({ lang, apartment });
    const guests = searchParams.get("guests");
    if (keepGuests && guests) params.set("guests", guests);
    return `${path}?${params.toString()}`;
  };
}
