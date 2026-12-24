import { Apartment, type Lang } from "@/app/types";

// One block of check-in information, e.g. "Key box" / "Code 1234, left of the door"
export type CheckinSection = { title: string; text: string };

// Content of one apartment: texts and address per language, one shared location
// ("lat, lng" coordinates, empty when not set)
export type CheckinInfo = Record<Lang, CheckinSection[]> & {
  address: Record<Lang, string>;
  location: string;
};

export const EMPTY_CHECKIN_INFO: CheckinInfo = {
  bg: [],
  en: [],
  address: { bg: "", en: "" },
  location: "",
};

export const CHECKIN_MAX_SECTIONS = 20;
export const CHECKIN_ADDRESS_MAX = 200;
export const CHECKIN_TITLE_MAX = 100;
export const CHECKIN_TEXT_MAX = 2000;

export const EMAIL_MAX = 254;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isApartment = (value: unknown): value is Apartment =>
  typeof value === "string" &&
  (Object.values(Apartment) as string[]).includes(value);

export const isLang = (value: unknown): value is Lang =>
  value === "bg" || value === "en";

export const isEmail = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= EMAIL_MAX &&
  EMAIL_PATTERN.test(value.trim());

export const APARTMENT_NAMES: Record<Apartment, Record<Lang, string>> = {
  [Apartment.Delux]: { bg: "Диманов 1 Delux", en: "Dimanov 1 Delux" },
  [Apartment.Downtown]: {
    bg: "Диманов 2 Downtown",
    en: "Dimanov 2 Downtown",
  },
};

// Validates untrusted addresses; returns null when the value is malformed
export function parseAddress(value: unknown): Record<Lang, string> | null {
  if (typeof value !== "object" || value === null) return null;
  const { bg, en } = value as Record<string, unknown>;
  if (
    typeof bg !== "string" ||
    typeof en !== "string" ||
    bg.length > CHECKIN_ADDRESS_MAX ||
    en.length > CHECKIN_ADDRESS_MAX
  ) {
    return null;
  }
  return { bg: bg.trim(), en: en.trim() };
}

const COORDINATES = /^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/;

// Normalizes "42.50, 27.47" (parentheses allowed) to "42.50, 27.47";
// "" when empty, null when it is not valid coordinates
export function parseLocation(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value
    .trim()
    .replace(/^\(|\)$/g, "")
    .trim();
  if (trimmed === "") return "";

  const match = COORDINATES.exec(trimmed);
  if (!match) return null;
  if (Math.abs(Number(match[1])) > 90 || Math.abs(Number(match[2])) > 180) {
    return null;
  }
  return `${match[1]}, ${match[2]}`;
}

// Google Maps directions to a location returned by parseLocation
export const mapsDirectionsUrl = (location: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${location.replace(", ", ",")}`;

// Validates and cleans untrusted sections; returns null when the value is malformed
export function parseSections(value: unknown): CheckinSection[] | null {
  if (!Array.isArray(value) || value.length > CHECKIN_MAX_SECTIONS) {
    return null;
  }

  const sections: CheckinSection[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const { title, text } = item as Record<string, unknown>;
    if (
      typeof title !== "string" ||
      typeof text !== "string" ||
      title.length > CHECKIN_TITLE_MAX ||
      text.length > CHECKIN_TEXT_MAX
    ) {
      return null;
    }
    if (title.trim() === "" && text.trim() === "") continue;
    sections.push({ title: title.trim(), text: text.trim() });
  }
  return sections;
}
