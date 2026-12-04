"use client";

import Link from "next/link";
import { HomeModernIcon } from "@heroicons/react/24/solid";
import ThemeToggle from "./ThemeToggle";
import LangToggle from "./LangToggle";
import { useAppHref } from "@/lib/useAppHref";

export default function BrandHeader() {
  const appHref = useAppHref();

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href={appHref("/", true)}
          className="flex items-center gap-2 text-brand"
        >
          <HomeModernIcon className="h-8 w-8" />
          <span className="text-xl font-extrabold tracking-tight">
            dimanov<span className="text-foreground">stays</span>
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
