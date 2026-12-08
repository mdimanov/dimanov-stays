"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { HomeModernIcon } from "@heroicons/react/24/solid";
import ThemeToggle from "./ThemeToggle";
import LangToggle from "./LangToggle";
import { useAppHref } from "@/lib/useAppHref";

export default function BrandHeader({
  fullWidth = false,
  badge,
  leading,
}: {
  fullWidth?: boolean;
  badge?: string;
  leading?: ReactNode;
}) {
  const appHref = useAppHref();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div
        className={`flex h-16 items-center justify-between px-4 sm:px-6 ${
          fullWidth ? "w-full" : "mx-auto max-w-6xl"
        }`}
      >
        <div className="flex items-center gap-2">
          {leading}
          <Link
            href={appHref("/", true)}
            className="flex items-center gap-2 text-brand"
          >
            <HomeModernIcon className="h-8 w-8" />
            <span
              className={`text-xl font-extrabold tracking-tight ${
                badge ? "hidden sm:inline" : ""
              }`}
            >
              dimanov<span className="text-foreground">stays</span>
            </span>
          </Link>
          {badge && (
            <span className="text-base font-semibold tracking-tight text-muted sm:text-xl">
              / {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
