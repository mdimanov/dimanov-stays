"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardDocumentCheckIcon,
  ShieldCheckIcon,
  WifiIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";
import {
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolid,
  ShieldCheckIcon as ShieldCheckSolid,
  WifiIcon as WifiSolid,
  PhoneIcon as PhoneSolid,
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
  const activeIndex = items.findIndex((item) => item.href === pathname);

  // Hide on the admin pages
  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      {/* Reserve space so the fixed nav doesn't cover page content */}
      <div aria-hidden className="h-24 shrink-0" />
      <nav
        aria-label="Guest navigation"
        className="fixed bottom-0 inset-x-0 z-20 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="relative mx-auto flex max-w-lg items-stretch justify-between px-1">
          {activeIndex >= 0 && (
            <li
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1 right-1"
            >
              <div
                className="h-full p-1 transition-transform duration-300 ease-out motion-reduce:transition-none"
                style={{
                  width: `${100 / items.length}%`,
                  transform: `translateX(${activeIndex * 100}%)`,
                }}
              >
                <div className="h-full rounded-xl bg-brand" />
              </div>
            </li>
          )}
          {items.map(({ href, bg, en, Icon, ActiveIcon }) => {
            const active = pathname === href;
            const label = lang === "bg" ? bg : en;
            return (
              <li key={href} className="flex-1 p-1">
                <Link
                  href={appHref(href, href === "/")}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? "text-brand-contrast"
                      : "text-muted hover:text-foreground"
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
    </>
  );
}
