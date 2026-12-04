"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardDocumentCheckIcon,
  ShieldCheckIcon,
  WifiIcon,
  PhoneIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import {
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolid,
  ShieldCheckIcon as ShieldCheckSolid,
  WifiIcon as WifiSolid,
  PhoneIcon as PhoneSolid,
  MapPinIcon as MapPinSolid,
} from "@heroicons/react/24/solid";
import { useLang } from "@/app/context/LangContext";
import { useAppHref } from "@/lib/useAppHref";

type IconProps = { className?: string };

const items = [
  {
    href: "/",
    bg: "Настаняване",
    en: "Check-in",
    Icon: (p: IconProps) => <ClipboardDocumentCheckIcon {...p} />,
    ActiveIcon: (p: IconProps) => <ClipboardDocumentCheckSolid {...p} />,
  },
  {
    href: "/rules",
    bg: "Правила",
    en: "Rules",
    Icon: (p: IconProps) => <ShieldCheckIcon {...p} />,
    ActiveIcon: (p: IconProps) => <ShieldCheckSolid {...p} />,
  },
  {
    href: "/wifi",
    bg: "Wi-Fi",
    en: "Wi-Fi",
    Icon: (p: IconProps) => <WifiIcon {...p} />,
    ActiveIcon: (p: IconProps) => <WifiSolid {...p} />,
  },
  {
    href: "/city",
    bg: "Град",
    en: "City",
    Icon: (p: IconProps) => <MapPinIcon {...p} />,
    ActiveIcon: (p: IconProps) => <MapPinSolid {...p} />,
  },
  {
    href: "/contacts",
    bg: "Контакти",
    en: "Contacts",
    Icon: (p: IconProps) => <PhoneIcon {...p} />,
    ActiveIcon: (p: IconProps) => <PhoneSolid {...p} />,
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { lang } = useLang();
  const appHref = useAppHref();

  // Hide on the admin guest list
  if (pathname.startsWith("/guests")) return null;

  return (
    <nav
      aria-label="Guest navigation"
      className="fixed bottom-0 inset-x-0 z-20 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1">
        {items.map(({ href, bg, en, Icon, ActiveIcon }) => {
          const active = pathname === href;
          const label = lang === "bg" ? bg : en;
          return (
            <li key={href} className="flex-1">
              <Link
                href={appHref(href, href === "/")}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? "text-brand" : "text-muted hover:text-foreground"
                }`}
              >
                {active ? (
                  <ActiveIcon className="h-8 w-8" />
                ) : (
                  <Icon className="h-8 w-8" />
                )}
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
