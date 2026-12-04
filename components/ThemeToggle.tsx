"use client";

import { useTheme } from "next-themes";
import { SunIcon, MoonIcon } from "@heroicons/react/24/solid";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="cursor-pointer p-2.5 rounded-full bg-brand text-brand-contrast shadow-brand hover:bg-brand-hover transition"
      aria-label="Toggle Theme"
    >
      <SunIcon className="w-5 h-5 hidden dark:block" />
      <MoonIcon className="w-5 h-5 block dark:hidden" />
    </button>
  );
}
