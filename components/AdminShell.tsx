"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BanknotesIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  CreditCardIcon,
  UsersIcon,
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
        <aside className="sticky top-0 h-dvh w-16 shrink-0 self-start overflow-y-auto border-r border-line bg-surface-muted sm:w-56">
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
                      title={label}
                      className={`flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors sm:justify-start ${
                        active
                          ? "bg-brand text-brand-contrast"
                          : "text-muted hover:bg-surface hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-6 w-6 shrink-0" aria-hidden />
                      <span className="sr-only sm:not-sr-only">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <BrandHeader fullWidth badge="Admin" />
          <main className="w-full min-w-0 flex-1 overflow-x-clip bg-background p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </AdminAccessProvider>
  );
}
