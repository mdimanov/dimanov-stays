"use client";

import { MapIcon, MapPinIcon } from "@heroicons/react/24/outline";
import InfoPage from "@/components/InfoPage";
import { useLang } from "../context/LangContext";
import { propertyInfo } from "@/lib/propertyInfo";

export default function CityPage() {
  const { lang } = useLang();

  return (
    <InfoPage title={lang === "bg" ? "Градът" : "City Guide"}>
      <ul className="space-y-3 mb-6">
        {propertyInfo.city.sights[lang].map((sight) => (
          <li
            key={sight}
            className="flex items-center gap-4 rounded-xl border border-line p-3.5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <MapPinIcon className="h-6 w-6" aria-hidden />
            </span>
            <span className="text-sm font-medium">{sight}</span>
          </li>
        ))}
      </ul>
      <a
        href={propertyInfo.city.mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-xl bg-brand px-8 py-3.5 text-[15px] font-semibold text-brand-contrast shadow-brand transition-all hover:bg-brand-hover"
      >
        <MapIcon className="h-5 w-5" />
        {lang === "bg" ? "Отвори картата" : "Open map"}
      </a>
    </InfoPage>
  );
}
