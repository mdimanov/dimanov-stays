// Dashboard numbers calculated from the Earnings and Expenses tables.

import {
  calcNights,
  EARNINGS_DESCRIPTIONS,
  EARNINGS_MONTHS,
  EARNINGS_PROPERTIES,
  nightlyRate,
  type Earning,
} from "@/lib/earnings";
import { EXPENSE_CATEGORIES, type Expense } from "@/lib/expenses";

export const PROPERTY_KEYS = EARNINGS_PROPERTIES;
export type PropertyKey = (typeof PROPERTY_KEYS)[number];
export type Selection = "all" | PropertyKey;

export const CHANNEL_KEYS = EARNINGS_DESCRIPTIONS;

const MONTH_NAMES: readonly string[] = EARNINGS_MONTHS;
const MONTH_ABBR = EARNINGS_MONTHS.map((m) => m.slice(0, 3).toLowerCase());
const STAY_PERIOD = /^\s*([A-Za-z]+)\s+(\d{1,2})\s*-\s*(\d{1,2})\s*$/;
const DATED = /^\d{4}-\d{2}/;

// Rows without a property only count under "All properties"
const inScope = (selection: Selection, property: string | undefined) =>
  selection === "all" || property === selection;

// The year comes from the row's date. When the month is far from the date's month
// (e.g. paid in January for a December stay) it moves to the neighbouring year.
function yearFor(date: string, month: number, fallbackYear: number) {
  if (!DATED.test(date)) return fallbackYear;
  const dateYear = Number(date.slice(0, 4));
  const dateMonth = Number(date.slice(5, 7)) - 1;
  if (month - dateMonth > 6) return dateYear - 1;
  if (dateMonth - month > 6) return dateYear + 1;
  return dateYear;
}

// Year and month (0-11) a row is booked under. The Month column wins over the date;
// rows with neither are skipped, and undated rows use the fallback year.
function bookedIn(
  row: { date: string; month: string },
  fallbackYear: number,
): { year: number; month: number } | null {
  let month = MONTH_NAMES.indexOf(row.month);
  if (month === -1 && DATED.test(row.date)) {
    month = Number(row.date.slice(5, 7)) - 1;
  }
  if (month < 0 || month > 11) return null;
  return { year: yearFor(row.date, month, fallbackYear), month };
}

// Nights of a stay per calendar month, keyed by year * 12 + month
function stayNights(row: Earning, fallbackYear: number) {
  const nightsByMonth = new Map<number, number>();

  const match = STAY_PERIOD.exec(row.period);
  if (!match) return nightsByMonth;

  const startMonth = MONTH_ABBR.indexOf(match[1].slice(0, 3).toLowerCase());
  if (startMonth === -1) return nightsByMonth;

  const year = yearFor(row.date, startMonth, fallbackYear);
  const nights = calcNights(row.period, year);
  if (!nights || nights < 0 || nights > 366) return nightsByMonth;

  const day = new Date(year, startMonth, Number(match[2]));
  for (let i = 0; i < nights; i++) {
    const key = day.getFullYear() * 12 + day.getMonth();
    nightsByMonth.set(key, (nightsByMonth.get(key) ?? 0) + 1);
    day.setDate(day.getDate() + 1);
  }
  return nightsByMonth;
}

// Earnings rows of the selected property that are booked in the given year
export function earningsIn(
  earnings: Earning[],
  selection: Selection,
  year: number,
  now = new Date(),
) {
  return earnings.filter(
    (e) =>
      inScope(selection, e.property) &&
      bookedIn(e, now.getFullYear())?.year === year,
  );
}

// Years that have data, newest first; the current year is always included
export function availableYears(
  earnings: Earning[],
  expenses: Expense[],
  now = new Date(),
) {
  const thisYear = now.getFullYear();
  const years = new Set<number>([thisYear]);
  for (const row of [...earnings, ...expenses]) {
    const when = bookedIn(row, thisYear);
    if (when) years.add(when.year);
  }
  return [...years].sort((a, b) => b - a);
}

export function computeStats(
  earnings: Earning[],
  expenses: Expense[],
  selection: Selection,
  year: number,
  now = new Date(),
) {
  const thisYear = now.getFullYear();
  const propertyCount = selection === "all" ? PROPERTY_KEYS.length : 1;

  const earningsByMonth = new Array<number>(12).fill(0);
  const expensesByMonth = new Array<number>(12).fill(0);
  const nightsByMonth = new Array<number>(12).fill(0);
  const rateSumByMonth = new Array<number>(12).fill(0);
  const rateCountByMonth = new Array<number>(12).fill(0);
  const channelTotals = new Map<string, number>();
  const categoryTotals = new Map<string, number>();

  for (const e of earnings) {
    if (!inScope(selection, e.property)) continue;

    const when = bookedIn(e, thisYear);
    if (when?.year === year) {
      const amount = e.amount ?? 0;
      earningsByMonth[when.month] += amount;

      // Net nightly rate of the booking (amount / nights), averaged per month below
      const rateYear = yearFor(e.date, when.month, thisYear);
      const rate = nightlyRate(e.amount, calcNights(e.period, rateYear));
      if (rate !== null) {
        rateSumByMonth[when.month] += rate;
        rateCountByMonth[when.month] += 1;
      }
      channelTotals.set(
        e.description,
        (channelTotals.get(e.description) ?? 0) + amount,
      );
    }

    for (const [key, nights] of stayNights(e, thisYear)) {
      if (Math.floor(key / 12) === year) nightsByMonth[key % 12] += nights;
    }
  }

  for (const x of expenses) {
    if (!inScope(selection, x.property)) continue;

    const when = bookedIn(x, thisYear);
    if (when?.year !== year) continue;

    const amount = x.amount ?? 0;
    expensesByMonth[when.month] += amount;
    categoryTotals.set(
      x.category,
      (categoryTotals.get(x.category) ?? 0) + amount,
    );
  }

  const daysIn = (month: number) => new Date(year, month + 1, 0).getDate();
  const occupancy = nightsByMonth.map((nights, month) =>
    Math.min(100, (nights / (daysIn(month) * propertyCount)) * 100),
  );

  // Overall occupancy runs from the first month with stays to the current month
  const firstStay = nightsByMonth.findIndex((n) => n > 0);
  const lastMonth =
    year === thisYear ? now.getMonth() : year < thisYear ? 11 : -1;
  let occupancyTotal = 0;
  if (firstStay !== -1 && lastMonth >= firstStay) {
    let nights = 0;
    let available = 0;
    for (let month = firstStay; month <= lastMonth; month++) {
      nights += nightsByMonth[month];
      available += daysIn(month) * propertyCount;
    }
    occupancyTotal = Math.min(100, (nights / available) * 100);
  }

  const totalEarnings = earningsByMonth.reduce((a, b) => a + b, 0);
  const totalExpenses = expensesByMonth.reduce((a, b) => a + b, 0);
  const profit = totalEarnings - totalExpenses;

  return {
    earnings: earningsByMonth,
    expenses: expensesByMonth,
    occupancy,
    // Net average price per night of the bookings made in each month (0 when none)
    avgNight: rateSumByMonth.map((sum, i) =>
      rateCountByMonth[i] ? sum / rateCountByMonth[i] : 0,
    ),
    // Months that have any earnings or expenses
    active: earningsByMonth.map((v, i) => v !== 0 || expensesByMonth[i] !== 0),
    channels: CHANNEL_KEYS.map((key) => ({
      key,
      value: channelTotals.get(key) ?? 0,
    })),
    categories: EXPENSE_CATEGORIES.map((key) => ({
      key,
      value: categoryTotals.get(key) ?? 0,
    })),
    totals: {
      earnings: totalEarnings,
      expenses: totalExpenses,
      profit,
      margin: totalEarnings ? (profit / totalEarnings) * 100 : 0,
      occupancy: occupancyTotal,
      nights: nightsByMonth.reduce((a, b) => a + b, 0),
    },
  };
}
