"use client";

import Image from "next/image";
import { useLang } from "@/app/context/LangContext";

export default function LangToggle() {
  const { lang, setLang } = useLang();
  const isBg = lang === "bg";

  return (
    <button
      onClick={() => setLang(isBg ? "en" : "bg")}
      aria-label={isBg ? "Switch to foreign guest (EN)" : "Switch to Bulgarian (BG)"}
      className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-foreground transition hover:bg-brand-soft"
    >
      <Image
        src={isBg ? "/flags/BG.png" : "/flags/EN.png"}
        alt=""
        width={24}
        height={14}
        className="block h-3.5 w-6 rounded-xs object-cover"
      />
      <span className="text-sm font-bold leading-none">
        {isBg ? "BG" : "EN"}
      </span>
    </button>
  );
}