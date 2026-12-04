"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Lang } from "@/app/types";
import { UserIcon, UsersIcon } from "@heroicons/react/24/outline";

type GuestNumberSelectProps = {
  lang: Lang;
  selectedGuests: number;
  setSelectedGuests: (value: number) => void;
};

export default function GuestNumberSelect({
  lang,
  selectedGuests,
  setSelectedGuests,
}: GuestNumberSelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSelect = (value: number) => {
    setSelectedGuests(value);

    const params = new URLSearchParams(searchParams.toString());
    params.set("guests", value.toString());
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">
        {lang === "bg" ? "Брой гости" : "Number of Guests"}
      </h2>
      <div className="flex gap-4 justify-center">
        {[1, 2, 3, 4].map((num) => (
          <button
            key={num}
            onClick={() => handleSelect(num)}
            className={`flex flex-col items-center w-full border rounded-xl p-1 sm:p-2 md:p-3
              hover:border-foreground transition cursor-pointer
              ${
                selectedGuests === num
                  ? "border-brand bg-brand-soft ring-1 ring-brand"
                  : "border-line bg-surface"
              }`}
          >
            {num === 1 ? (
              <UserIcon className="w-5 h-5 text-brand mb-1" aria-hidden />
            ) : (
              <UsersIcon className="w-5 h-5 text-brand mb-1" aria-hidden />
            )}
            <span className="font-semibold text-xs whitespace-nowrap">
              {lang === "bg"
                ? `${num} ${num > 1 ? "гости" : "гост"}`
                : `${num} Guest${num > 1 ? "s" : ""}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
