"use client";

import type { ReactNode } from "react";
import { useAdminT } from "@/app/admin/translations";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-md bg-line ${className}`}
    />
  );
}

// Announces the loading state to screen readers while the visuals are skeletons
function LoadingRegion({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const t = useAdminT();
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{t.loading}</span>
      {children}
    </div>
  );
}

const CELL_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-full", "w-5/6", "w-1/3"];

// Placeholder rows for the admin tables; `bordered` matches the spreadsheet-style tables
export function TableSkeletonRows({
  cols,
  rows = 6,
  bordered = false,
}: {
  cols: number;
  rows?: number;
  bordered?: boolean;
}) {
  const t = useAdminT();
  return Array.from({ length: rows }, (_, r) => (
    <tr
      key={r}
      aria-hidden={r === 0 ? undefined : true}
      className={bordered ? "" : "border-t border-line"}
    >
      {Array.from({ length: cols }, (_, c) => (
        <td
          key={c}
          className={bordered ? "h-9 border border-line px-2" : "h-9 px-4"}
        >
          {r === 0 && c === 0 && <span className="sr-only">{t.loading}</span>}
          <Skeleton
            className={`h-4 ${CELL_WIDTHS[(r + c) % CELL_WIDTHS.length]}`}
          />
        </td>
      ))}
    </tr>
  ));
}

const cardClass = "rounded-2xl border border-line bg-surface p-5 shadow-card";

export function DashboardSkeleton() {
  return (
    <LoadingRegion>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Skeleton className="h-11 w-72 rounded-xl" />
        <Skeleton className="h-11 w-24 rounded-xl sm:ml-auto" />
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={cardClass}>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-4 h-8 w-2/3" />
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <div className={cardClass}>
          <Skeleton className="h-5 w-1/3" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
        <div className={cardClass}>
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="mt-5 h-56 w-full" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={cardClass}>
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-5 h-40 w-full" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function CheckinSkeleton() {
  return (
    <LoadingRegion>
      <Skeleton className="h-80 w-full rounded-2xl" />
      <Skeleton className="mt-4 h-10 w-28 rounded-xl" />
    </LoadingRegion>
  );
}

export function BookingsSkeleton() {
  return (
    <LoadingRegion>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Skeleton className="h-11 w-96 max-w-full rounded-xl" />
        <Skeleton className="h-11 w-44 rounded-xl sm:ml-auto" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className={cardClass}>
          <div className="mb-4 flex items-center gap-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="ml-auto h-9 w-28 rounded-lg" />
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg sm:h-20" />
            ))}
          </div>
        </div>

        <div className="grid content-start gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className={`${cardClass} flex flex-col`}>
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <div className="mt-auto pt-4">
                <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
