import { Apartment, type Lang } from "@/app/types";

// One block of check-in information, e.g. "Key box" / "Code 1234, left of the door"
export type CheckinSection = { title: string; text: string };

// Content of one apartment, kept separately for every language
export type CheckinInfo = Record<Lang, CheckinSection[]>;

export const CHECKIN_MAX_SECTIONS = 20;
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