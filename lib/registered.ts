"use client";

import { useSyncExternalStore } from "react";
import type { Apartment } from "@/app/types";

// Flag kept in this browser once the guest information (and email) of an
// apartment has been submitted, so the welcome page can show the check-in details
const keyFor = (apartment: Apartment) =>
  `dimanov-stays:registered:${apartment}`;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function markRegistered(apartment: Apartment) {
  try {
    localStorage.setItem(keyFor(apartment), "1");
  } catch {
    // Storage can be unavailable (private mode); the form just stays visible
  }
  listeners.forEach((listener) => listener());
}

export function useRegistered(apartment: Apartment): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(keyFor(apartment)) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
}
