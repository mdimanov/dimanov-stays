"use client";

import { useEffect, useState } from "react";
import { MapPinIcon } from "@heroicons/react/24/solid";
import type { Apartment, Lang } from "@/app/types";
import { type CheckinSection, mapsDirectionsUrl } from "@/lib/checkin";
import RichText from "@/components/RichText";
import { Skeleton } from "@/components/AdminSkeletons";

type Loaded = {
  key: string;
  sections: CheckinSection[];
  address: string;
  location: string;
};

// The check-in information of one apartment: address, directions and the texts.
// Shows a skeleton while loading; renders nothing when nothing is set up.
export default function CheckinDetails({
  lang,
  apartment,
  emailSent,
  className = "",
}: {
  lang: Lang;
  apartment: Apartment;
  emailSent?: string | null;
  className?: string;
}) {
  const key = `${apartment}:${lang}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ apartment, lang });
    const empty: Loaded = { key, sections: [], address: "", location: "" };

    fetch(`/api/checkin?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) =>
        setLoaded({
          key,
          sections: Array.isArray(data?.sections) ? data.sections : [],
          address: typeof data?.address === "string" ? data.address : "",
          location: typeof data?.location === "string" ? data.location : "",
        }),
      )
      .catch((error) => {
        // The page is still usable without the check-in details
        if (error?.name !== "AbortError") setLoaded(empty);
      });

    return () => controller.abort();
  }, [apartment, lang, key]);

  if (!loaded || loaded.key !== key) {
    return (
      <section
        role="status"
        aria-busy="true"
        className={`text-left ${className}`}
      >
        <span className="sr-only">
          {lang === "bg" ? "Зареждане..." : "Loading..."}
        </span>
        <Skeleton className="h-8 w-64 max-w-full" />
        <ul className="mt-4 flex flex-col gap-3" aria-hidden>
          <li className="rounded-xl border border-line bg-brand-soft p-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-3 h-4 w-3/4" />
            <Skeleton className="mt-4 h-10 w-56 rounded-xl" />
          </li>
          {Array.from({ length: 2 }, (_, i) => (
            <li
              key={i}
              className="rounded-xl border border-line bg-brand-soft p-4"
            >
              <Skeleton className="h-5 w-32" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const { sections, address, location } = loaded;
  if (sections.length === 0 && !address && !location) return null;

  return (
    <section className={`text-left ${className}`}>
      <h2 className="text-2xl font-bold text-foreground">
        {lang === "bg" ? "Информация за настаняване" : "Check-in information"}
      </h2>
      {emailSent === "1" && (
        <p className="mt-1 text-sm text-muted">
          {lang === "bg"
            ? "Изпратихме я и на Вашия имейл."
            : "We have also sent it to your email."}
        </p>
      )}
      {emailSent === "0" && (
        <p className="mt-1 text-sm text-muted">
          {lang === "bg"
            ? "Не успяхме да изпратим имейл – моля, запазете тази информация."
            : "We could not send the email – please keep this information."}
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {(address || location) && (
          <li className="rounded-xl border border-line bg-brand-soft p-4">
            {address && (
              <>
                <h3 className="mb-1 font-semibold text-foreground">
                  {lang === "bg" ? "Адрес" : "Address"}
                </h3>
                <p className="text-sm leading-relaxed text-muted">{address}</p>
              </>
            )}
            {location && (
              <a
                href={mapsDirectionsUrl(location)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-contrast shadow-brand transition hover:bg-brand-hover ${address ? "mt-3" : ""}`}
              >
                <MapPinIcon className="h-5 w-5" aria-hidden />
                {lang === "bg"
                  ? "Навигация в Google Maps"
                  : "Get directions in Google Maps"}
              </a>
            )}
          </li>
        )}
        {sections.map((section, index) => (
          <li
            key={index}
            className="rounded-xl border border-line bg-brand-soft p-4"
          >
            {section.title && (
              <h3 className="mb-1 font-semibold text-foreground">
                {section.title}
              </h3>
            )}
            {section.text && (
              <RichText
                text={section.text}
                className="text-sm leading-relaxed text-muted"
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
