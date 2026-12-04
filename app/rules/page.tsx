"use client";

import { ComponentType, SVGProps } from "react";
import {
  ArrowRightEndOnRectangleIcon,
  ArrowLeftStartOnRectangleIcon,
  UsersIcon,
  SpeakerXMarkIcon,
  MusicalNoteIcon,
  PowerIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import InfoPage from "@/components/InfoPage";
import { PawIcon, CigaretteIcon } from "@/components/RuleIcons";
import { useLang } from "../context/LangContext";
import { propertyInfo } from "@/lib/propertyInfo";

type RuleId = (typeof propertyInfo.rules)[number]["id"];

const ruleIcons: Record<
  RuleId,
  { Icon: ComponentType<SVGProps<SVGSVGElement>>; prohibited?: boolean }
> = {
  checkIn: { Icon: ArrowRightEndOnRectangleIcon },
  checkOut: { Icon: ArrowLeftStartOnRectangleIcon },
  guests: { Icon: UsersIcon },
  pets: { Icon: PawIcon, prohibited: true },
  smoking: { Icon: CigaretteIcon, prohibited: true },
  quiet: { Icon: SpeakerXMarkIcon },
  events: { Icon: MusicalNoteIcon, prohibited: true },
  appliances: { Icon: PowerIcon },
  lockUp: { Icon: LockClosedIcon },
};

export default function RulesPage() {
  const { lang } = useLang();

  return (
    <InfoPage title={lang === "bg" ? "Правила на къщата" : "House Rules"}>
      <ul className="space-y-3">
        {propertyInfo.rules.map((rule) => {
          const { Icon, prohibited } = ruleIcons[rule.id];
          return (
            <li
              key={rule.id}
              className="flex items-center gap-4 rounded-xl border border-line p-3.5"
            >
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Icon className="h-6 w-6" aria-hidden />
                {prohibited && (
                  <svg
                    viewBox="0 0 24 24"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden
                  >
                    <path
                      d="M5 19 19 5"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </span>
              <span className="text-sm font-medium">{rule[lang]}</span>
            </li>
          );
        })}
      </ul>
    </InfoPage>
  );
}
