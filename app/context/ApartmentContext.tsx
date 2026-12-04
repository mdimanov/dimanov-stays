"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Apartment } from "@/app/types";

type ApartmentContextType = {
  apartment: Apartment;
  setApartment: (value: Apartment) => void;
};

const ApartmentContext = createContext<ApartmentContextType | undefined>(
  undefined,
);

export function ApartmentProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const param = searchParams.get("apartment");

  const initial = Object.values(Apartment).includes(param as Apartment)
    ? (param as Apartment)
    : Apartment.Delux;

  const [apartment, setApartment] = useState<Apartment>(initial);

  return (
    <ApartmentContext.Provider value={{ apartment, setApartment }}>
      {children}
    </ApartmentContext.Provider>
  );
}

export function useApartment() {
  const context = useContext(ApartmentContext);

  if (!context) {
    throw new Error("useApartment must be used inside ApartmentProvider");
  }

  return context;
}
