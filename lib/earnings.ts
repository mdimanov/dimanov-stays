export type Earning = {
  id: string;
  date: string; // YYYY-MM-DD or ""
  month: string;
  description: string;
  property?: string; // "delux" | "downtown" | "" (older rows have none)
  amount: number | null;
  reservation: string;
  period: string;
  accounted: boolean;
};

// Stored values for the Month and Description selects ("" = not chosen)
export const EARNINGS_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const EARNINGS_DESCRIPTIONS = ["Booking", "Airbnb", "Host"] as const;

// Same values as the guests' apartment field
export const EARNINGS_PROPERTIES = ["delux", "downtown"] as const;

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

const MS_PER_DAY = 86_400_000;

function daysInMonth(monthName: string, year: number): number {
  const month = MONTHS.indexOf(monthName.trim().slice(0, 3).toLowerCase());
  return month === -1 ? NaN : new Date(year, month + 1, 0).getDate();
}

/**
 * Port of the spreadsheet "Nights" formula.
 * Supports "Dec 5-8" and month rollover such as "Dec 28-3".
 * If the part after the first "-" also contains a "-", both sides are parsed as dates.
 * Returns null where the spreadsheet would return an error.
 */
export function calcNights(period: string, year: number): number | null {
  const dash = period.indexOf("-");
  if (dash === -1) return null;

  const left = period.slice(0, dash);
  const right = period.slice(dash + 1).trim();

  if (right.includes("-")) {
    const nights = (Date.parse(right) - Date.parse(left)) / MS_PER_DAY;
    return Number.isFinite(nights) ? Math.round(nights) : null;
  }

  const space = period.indexOf(" ");
  if (space === -1 || space > dash) return null;

  const start = Number(period.slice(space + 1, dash).trim());
  const end = Number(right);
  if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
  if (start < 1 || end < 1) return null;

  if (end < start) {
    const days = daysInMonth(period.slice(0, space), year);
    return Number.isNaN(days) ? null : end + days - start;
  }

  return end - start;
}

// Year a row belongs to: the year of its date, or the current year when it has none
export function rowYear(date: string): string {
  return /^\d{4}/.test(date)
    ? date.slice(0, 4)
    : String(new Date().getFullYear());
}

// Years for the year filter, newest first; the current year is always included
export function yearOptionsOf(dates: string[]): string[] {
  const years = new Set([rowYear(""), ...dates.map(rowYear)]);
  return [...years].sort().reverse();
}

export function parseAmount(value: string): number | null {
  if (value.trim() === "") return null;
  const amount = Number(value.replace(",", "."));
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null;
}

// =IFERROR(Amount/Nights,"")
export function nightlyRate(
  amount: number | null,
  nights: number | null,
): number | null {
  if (amount === null || !nights) return null;
  return amount / nights;
}

// =AVERAGE(...) - empty values are ignored
export function average(values: (number | null)[]): number | null {
  const numbers = values.filter((v): v is number => v !== null);
  if (numbers.length === 0) return null;
  return numbers.reduce((sum, v) => sum + v, 0) / numbers.length;
}

// Net Avg. Stay Price: the average of every row's nightly rate (was =AVERAGE(H2:H19))
export function netAvgStayPrice(
  earnings: Earning[],
  fallbackYear: number,
): number | null {
  return average(
    earnings.map((e) => {
      const year = /^\d{4}/.test(e.date)
        ? Number(e.date.slice(0, 4))
        : fallbackYear;
      return nightlyRate(e.amount, calcNights(e.period, year));
    }),
  );
}
