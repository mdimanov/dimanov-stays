"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Lang } from "@/app/types";
import { UserIcon, UsersIcon } from "@heroicons/react/24/outline";
import {
  UserIcon as UserIconSolid,
  UsersIcon as UsersIconSolid,
} from "@heroicons/react/24/solid";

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

  const iconClass = (selected: boolean) =>
    `w-5 h-5 mb-1 ${selected ? "text-brand-contrast" : "text-brand"}`;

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
                  ? "border-brand bg-brand text-brand-contrast ring-1 ring-brand"
                  : "border-line bg-surface"
              }`}
          >
            {num === 1 ? (
              selectedGuests === num ? (
                <UserIconSolid className={iconClass(true)} aria-hidden />
              ) : (
                <UserIcon className={iconClass(false)} aria-hidden />
              )
            ) : selectedGuests === num ? (
              <UsersIconSolid className={iconClass(true)} aria-hidden />
            ) : (
              <UsersIcon className={iconClass(false)} aria-hidden />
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
