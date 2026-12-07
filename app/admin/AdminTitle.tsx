"use client";

import { type AdminPage, useAdminT } from "@/app/admin/translations";

export default function AdminTitle({ page }: { page: AdminPage }) {
  const t = useAdminT();

  return (
    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
      {t[page]}
    </h1>
  );
}
