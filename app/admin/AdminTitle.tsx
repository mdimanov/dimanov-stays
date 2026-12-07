"use client";

import { type AdminPage, useAdminT } from "@/app/admin/translations";

export default function AdminTitle({ page }: { page: AdminPage }) {
  const t = useAdminT();

  return (
    <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
      {t[page]}
    </h1>
  );
}
