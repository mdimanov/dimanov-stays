import type { Earning } from "@/lib/earnings";
import type { Expense } from "@/lib/expenses";

// Part of each booking's earning that goes to whoever cleans it
export const CLEANING_FEE = 30;
// Gosho is the one cleaning by default; each booking can be switched to Caf
export const DEFAULT_CLEANER = "Gosho";
// Cleaned by someone else: nobody takes the fee, the cleaning is entered as an expense
export const OTHER_CLEANER = "Other";
export const CLEANERS = ["Caf", "Gosho", OTHER_CLEANER] as const;

const toCents = (amount: number | null) => Math.round((amount ?? 0) * 100);

// What a saved receipt keeps of each row, so it can be shown exactly as it was calculated
export type EarningLine = Pick<
  Earning,
  "description" | "reservation" | "period" | "amount"
> & {
  cleaner?: string; // who cleaned this booking; older receipts have none
};
export type ExpenseLine = Pick<
  Expense,
  "description" | "category" | "paidBy" | "amount"
>;

export type SavedCalculation = {
  id: string;
  createdAt: string; // ISO timestamp
  earnings: EarningLine[];
  expenses: ExpenseLine[];
  result: Calculation;
};

export type Person = {
  share: number;
  settlement: number;
  fee: number;
  cleanings?: number; // older receipts have none
  total: number;
};

export type Calculation = {
  bookings: number;
  earnings: number;
  expenses: number;
  expensesCaf: number;
  expensesGosho: number;
  fee: number; // CLEANING_FEE for every booking cleaned by Caf or Gosho, taken out of the earnings
  pool: number; // earnings minus the cleaning fees, split equally
  // Half of the difference between what the two paid; positive = Caf returns it to Gosho,
  // negative = Gosho returns it to Caf
  settlement: number;
  // fee: the cleaning fees this person receives, for the `cleanings` bookings they cleaned
  caf: Person;
  gosho: Person;
  // Caf holds all the earnings, so Gosho's total is what Caf sends to him.
  // Negative means Gosho has to send that amount to Caf.
  transfer: number;
};

/**
 * All amounts are returned in cents, so the split never drifts by fractions of a cent.
 *
 * 1. The cleaning fee of every booking is already inside the earnings: it is taken out
 *    first and goes to whoever cleaned that booking (Caf and Gosho can split the
 *    bookings of one calculation).
 * 2. What is left of the earnings is split equally between Caf and Gosho.
 * 3. Expenses are split equally too: the one who paid less returns half of the
 *    difference, e.g. Caf paid 20 and Gosho paid 60 -> Caf returns 1/2 (60 - 20) = 20.
 *
 * Every earning lands in Caf's account, so Gosho's total is what Caf sends him.
 */
export function calculate(
  earnings: Pick<EarningLine, "amount" | "cleaner">[],
  expenses: Pick<ExpenseLine, "amount" | "paidBy">[],
): Calculation {
  const earned = earnings.reduce((sum, e) => sum + toCents(e.amount), 0);
  const spentBy = (name: string) =>
    expenses
      .filter((x) => x.paidBy === name)
      .reduce((sum, x) => sum + toCents(x.amount), 0);

  const expensesCaf = spentBy("Caf");
  const expensesGosho = spentBy("Gosho");
  const cleanedBy = (name: string) =>
    earnings.filter((e) => (e.cleaner ?? DEFAULT_CLEANER) === name).length;
  const cafCleanings = cleanedBy("Caf");
  const goshoCleanings = cleanedBy("Gosho");

  const cafFee = cafCleanings * CLEANING_FEE * 100;
  const goshoFee = goshoCleanings * CLEANING_FEE * 100;
  const fee = cafFee + goshoFee;
  const pool = earned - fee;

  // An odd cent stays with Caf, who holds the money
  const goshoShare = Math.floor(pool / 2);
  const cafShare = pool - goshoShare;

  // Rounded toward zero, so an odd cent stays with whoever has to pay
  const settlement = Math.trunc((expensesGosho - expensesCaf) / 2);

  const caf: Person = {
    share: cafShare,
    settlement: -settlement,
    fee: cafFee,
    cleanings: cafCleanings,
    total: cafShare - settlement + cafFee,
  };
  const gosho: Person = {
    share: goshoShare,
    settlement,
    fee: goshoFee,
    cleanings: goshoCleanings,
    total: goshoShare + settlement + goshoFee,
  };

  return {
    bookings: earnings.length,
    earnings: earned,
    expenses: expensesCaf + expensesGosho,
    expensesCaf,
    expensesGosho,
    fee,
    pool,
    settlement,
    caf,
    gosho,
    transfer: gosho.total,
  };
}

export const formatCents = (cents: number) => (cents / 100).toFixed(2);
