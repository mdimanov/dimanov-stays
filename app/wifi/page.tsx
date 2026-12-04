"use client";

import { useState } from "react";
import { ClipboardDocumentIcon, CheckIcon } from "@heroicons/react/24/outline";
import InfoPage from "@/components/InfoPage";
import { useLang } from "../context/LangContext";
import { useApartment } from "../context/ApartmentContext";
import { propertyInfo } from "@/lib/propertyInfo";

function CopyRow({
  label,
  value,
  copyable = false,
  bordered = true,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  bordered?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl p-4 ${
        bordered ? "border border-line" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="truncate font-semibold">{value}</p>
      </div>
      {copyable && (
        <button
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="shrink-0 cursor-pointer rounded-full bg-brand p-2.5 text-brand-contrast hover:bg-brand-hover transition"
        >
          {copied ? (
            <CheckIcon className="h-5 w-5" />
          ) : (
            <ClipboardDocumentIcon className="h-5 w-5" />
          )}
        </button>
      )}
    </div>
  );
}

export default function WifiPage() {
  const { lang } = useLang();
  const { apartment } = useApartment();
  const network = propertyInfo.wifi.networks[apartment];

  return (
    <InfoPage title="Wi-Fi">
      <div className="space-y-3">
        <CopyRow
          label={lang === "bg" ? "Име на мрежата" : "Network name"}
          value={network.name}
          bordered={false}
        />
        <CopyRow
          label={lang === "bg" ? "Парола" : "Password"}
          value={propertyInfo.wifi.password}
          copyable
        />
      </div>
    </InfoPage>
  );
}
