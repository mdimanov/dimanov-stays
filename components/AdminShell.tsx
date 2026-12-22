"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowsRightLeftIcon,
  Bars3Icon,
  BanknotesIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  CreditCardIcon,
  KeyIcon,
  UsersIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import AccessCodeModal from "@/components/AccessCodeModal";
import BrandHeader from "@/components/BrandHeader";
import { AdminAccessProvider } from "@/app/admin/AdminContext";
import { useAdminT } from "@/app/admin/translations";
import { useAppHref } from "@/lib/useAppHref";

const MAX_ATTEMPTS = 3;
const STORAGE_KEY = "admin-access";
const SESSION_MS = 24 * 60 * 60 * 1000; // 1 day

function saveSession(code: string) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ code, expires: Date.now() + SESSION_MS }),
    );
  } catch {
    // Storage unavailable: the code is simply asked again next time
  }
}

function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function readSession(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const { code, expires } = JSON.parse(raw);
    if (
      typeof code === "string" &&
      typeof expires === "number" &&
      expires > Date.now()
    ) {
      return code;
    }
  } catch {
    // malformed value
  }
  clearSession();
  return null;
}

const menu = [
  { href: "/admin/dashboard", key: "dashboard", Icon: ChartBarIcon },
  { href: "/admin/earnings", key: "earnings", Icon: BanknotesIcon },
  { href: "/admin/expenses", key: "expenses", Icon: CreditCardIcon },
  { href: "/admin/bookings", key: "bookings", Icon: CalendarDaysIcon },
  { href: "/admin/calculation", key: "calculation", Icon: CalculatorIcon },
  { href: "/admin/checkin", key: "checkin", Icon: KeyIcon },
  { href: "/admin/guests", key: "guests", Icon: UsersIcon },
] as const;

export default function AdminShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useAdminT();
  const appHref = useAppHref();
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  // True until a saved code (if any) has been checked, so the modal doesn't flash
  const [restoring, setRestoring] = useState(true);
  // Mobile drawer; on larger screens the menu is always shown
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const restore = async () => {
      const saved = readSession();
      if (saved) {
        try {
          const res = await fetch("/api/admin/verify", {
            headers: { "x-access-code": saved },
          });
          if (res.ok) {
            setAccessCode(saved);
          } else if (res.status === 401) {
            clearSession();
          }
        } catch (err) {
          console.error(err);
        }
      }
      setRestoring(false);
    };

    restore();
  }, []);

  // The server checks the code; admin pages render only after it passes
  const verifyCode = async (code: string) => {
    setVerifying(true);
    setCodeError(null);
    try {
      const res = await fetch("/api/admin/verify", {
        headers: { "x-access-code": code },
      });

      if (res.status === 401) {
        const used = attempts + 1;
        setAttempts(used);

        if (used >= MAX_ATTEMPTS) {
          setCodeError(t.wrongCodeRedirect);
          router.replace("/");
        } else {
          setCodeError(t.wrongCode(MAX_ATTEMPTS - used));
        }
        return;
      }

      if (!res.ok) throw new Error("Failed to verify access code");

      setAccessCode(code);
      saveSession(code);
    } catch (err) {
      console.error(err);
      setCodeError(t.genericError);
    } finally {
      setVerifying(false);
    }
  };

  if (accessCode === null) {
    if (restoring) return <BrandHeader badge="Admin" />;

    return (
      <>
        <BrandHeader badge="Admin" />
        <AccessCodeModal
          open
          title={t.accessTitle}
          message={t.accessMessage}
          submitLabel={t.accessSubmit}
          cancelLabel={t.accessCancel}
          loading={verifying || attempts >= MAX_ATTEMPTS}
          error={codeError}
          onSubmit={verifyCode}
          onCancel={() => router.replace("/")}
        />
      </>
    );
  }

  return (
    <AdminAccessProvider value={accessCode}>
      <div className="flex flex-1">
        {/* Dims the page behind the open drawer on mobile */}
        <div
          aria-hidden
          onClick={() => setMenuOpen(false)}
          className={`fixed inset-x-0 top-16 bottom-0 z-20 bg-black/40 transition-opacity duration-300 sm:hidden ${
            menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
        <aside
          id="admin-menu"
          className={`fixed top-16 bottom-0 left-0 z-20 w-64 overflow-y-auto border-r border-line bg-surface-muted transition-[transform,visibility] duration-300 ease-out sm:sticky sm:top-0 sm:bottom-auto sm:h-dvh sm:w-56 sm:shrink-0 sm:translate-x-0 sm:self-start sm:visible ${
            menuOpen ? "translate-x-0" : "invisible -translate-x-full"
          }`}
        >
          <nav aria-label={t.navLabel} className="p-2">
            <ul className="flex flex-col gap-1">
              {menu.map(({ href, key, Icon }) => {
                const active = pathname.startsWith(href);
                const label = t[key];
                return (
                  <li key={href}>
                    <Link
                      href={appHref(href)}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-brand text-brand-contrast"
                          : "text-muted hover:bg-surface hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-6 w-6 shrink-0" aria-hidden />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 border-t border-line pt-2">
              <Link
                href={appHref("/")}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-foreground"
              >
                <ArrowsRightLeftIcon className="h-6 w-6 shrink-0" aria-hidden />
                <span>{t.switchToGuest}</span>
              </Link>
            </div>
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <BrandHeader
            fullWidth
            badge="Admin"
            leading={
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="admin-menu"
                aria-label={menuOpen ? t.closeMenu : t.openMenu}
                className="relative -ml-2 h-10 w-10 shrink-0 cursor-pointer rounded-xl text-foreground transition hover:bg-surface-muted sm:hidden"
              >
                <Bars3Icon
                  className={`absolute inset-0 m-auto h-6 w-6 transition duration-300 ${
                    menuOpen ? "rotate-90 opacity-0" : "rotate-0 opacity-100"
                  }`}
                  aria-hidden
                />
                <XMarkIcon
                  className={`absolute inset-0 m-auto h-6 w-6 transition duration-300 ${
                    menuOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
                  }`}
                  aria-hidden
                />
              </button>
            }
          />
          <main className="w-full min-w-0 flex-1 overflow-x-clip bg-background p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </AdminAccessProvider>
  );
}
