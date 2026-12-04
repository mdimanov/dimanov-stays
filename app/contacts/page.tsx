"use client";

import {
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  TagIcon,
} from "@heroicons/react/24/outline";
import InfoPage from "@/components/InfoPage";
import { useLang } from "../context/LangContext";
import { propertyInfo } from "@/lib/propertyInfo";

const rowClass =
  "flex items-center gap-4 rounded-xl border border-line p-3.5 hover:border-foreground transition";
const staticRowClass =
  "flex items-center gap-4 rounded-xl border border-line p-3.5";
const iconWrap =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand";

export default function ContactsPage() {
  const { lang } = useLang();
  const { host, phone, email, emergency, discount } = propertyInfo.contacts;

  return (
    <InfoPage title={lang === "bg" ? "Контакти" : "Contacts"}>
      <div className="space-y-3">
        <div className={staticRowClass}>
          <span className={iconWrap}>
            <UserIcon className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted">
              {lang === "bg" ? "Домакин" : "Host"}
            </span>
            <span className="block wrap-break-word text-sm font-semibold sm:text-base">
              {host}
            </span>
          </span>
        </div>
        <a href={`tel:${phone.replace(/\s/g, "")}`} className={rowClass}>
          <span className={iconWrap}>
            <PhoneIcon className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted">
              {lang === "bg" ? "Телефон" : "Phone"}
            </span>
            <span className="block wrap-break-word text-sm font-semibold sm:text-base">
              {phone}
            </span>
          </span>
        </a>
        <a href={`mailto:${email}`} className={rowClass}>
          <span className={iconWrap}>
            <EnvelopeIcon className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted">
              {lang === "bg" ? "Имейл" : "Email"}
            </span>
            <span className="block wrap-break-word text-sm font-semibold sm:text-base">
              {email}
            </span>
          </span>
        </a>
        <a href={`tel:${emergency}`} className={rowClass}>
          <span className={iconWrap}>
            <ExclamationTriangleIcon className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted">
              {lang === "bg" ? "Спешен случай" : "Emergency"}
            </span>
            <span className="block wrap-break-word text-sm font-semibold sm:text-base">
              {emergency}
            </span>
          </span>
        </a>
      </div>

      <div className="mt-6 flex items-center gap-4 rounded-xl bg-brand-soft p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
          <TagIcon className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <span className="block text-base font-bold text-foreground">
            {lang === "bg" ? "Отстъпка" : "Discount"}
          </span>
          <p className="text-sm font-medium">{discount[lang]}</p>
        </div>
      </div>
    </InfoPage>
  );
}
