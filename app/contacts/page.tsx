"use client";

import {
  PhoneIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  TagIcon,
} from "@heroicons/react/24/outline";
import InfoPage from "@/components/InfoPage";
import { useLang } from "../context/LangContext";
import { propertyInfo } from "@/lib/propertyInfo";

const rowClass =
  "flex items-center gap-4 rounded-xl border border-line p-4 hover:border-foreground transition";
const iconWrap =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand";

export default function ContactsPage() {
  const { lang } = useLang();
  const { host, phone, email, emergency, discount } = propertyInfo.contacts;

  return (
    <InfoPage title={lang === "bg" ? "Контакти" : "Contacts"}>
      <p className="text-center text-muted mb-5">{host}</p>
      <div className="space-y-3">
        <a href={`tel:${phone.replace(/\s/g, "")}`} className={rowClass}>
          <span className={iconWrap}>
            <PhoneIcon className="h-5 w-5" />
          </span>
          <span className="font-semibold">{phone}</span>
        </a>
        <a href={`mailto:${email}`} className={rowClass}>
          <span className={iconWrap}>
            <EnvelopeIcon className="h-5 w-5" />
          </span>
          <span className="font-semibold">{email}</span>
        </a>
        <a href={`tel:${emergency}`} className={rowClass}>
          <span className={iconWrap}>
            <ExclamationTriangleIcon className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-xs text-muted">
              {lang === "bg" ? "Спешен случай" : "Emergency"}
            </span>
            <span className="font-semibold">{emergency}</span>
          </span>
        </a>
      </div>

      <div className="mt-6 flex items-start gap-4 rounded-xl bg-brand-soft p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-contrast">
          <TagIcon className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium">{discount[lang]}</p>
      </div>
    </InfoPage>
  );
}
