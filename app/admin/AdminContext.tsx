"use client";

import { createContext, useContext } from "react";

const AdminContext = createContext<string | null>(null);

export const AdminAccessProvider = AdminContext.Provider;

// Access code verified by the admin shell; sent as `x-access-code` to the API
export function useAdminAccessCode(): string {
  const code = useContext(AdminContext);
  if (code === null) {
    throw new Error("useAdminAccessCode must be used inside AdminShell");
  }
  return code;
}
