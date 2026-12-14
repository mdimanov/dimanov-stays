import type { Earning } from "@/lib/earnings";
import type { Expense } from "@/lib/expenses";

// Paid by "Caf" (who receives every earning) to "Gosho" for each booking in a calculation
export const CLEANING_FEE = 30;

const toCents = (amount: number | null) => Math.round((amount ?? 0) * 100);

// What a saved receipt keeps of each row, so it can be shown exactly as it was calculated
export type EarningLine = Pick<
  Earning,
  "description" | "reservation" | "period" | "amount"
>;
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

export type Calculation = {
  bookings: number;
  earnings: number;
  expenses: number;
  expensesCaf: number;
  expensesGosho: number;
  fee: number; // CLEANING_FEE for every booking
  // Half of the difference between what the two paid; positive = Caf returns it to Gosho,
  // negative = Gosho returns it to Caf
  settlement: number;
  caf: { share: number; settlement: number; fee: number; total: number };
  gosho: { share: number; settlement: number; fee: number; total: number };
  // Caf holds all the earnings, so Gosho's total is what Caf sends to him.
  // Negative means Gosho has to send that amount to Caf.
  transfer: number;
};

/**
 * All amounts are returned in cents, so the split never drifts by fractions of a cent.
 *
 * 1. Every earning lands in Caf's account and is split equally.
 * 2. Expenses are split equally too: the one who paid less returns half of the
 *    difference, e.g. Caf paid 20 and Gosho paid 60 -> Caf returns 1/2 (60 - 20) = 20.
 * 3. On top of that, Caf sends Gosho CLEANING_FEE for each booking (earning).
 */
export function calculate(
  earnings: Pick<EarningLine, "amount">[],
  expenses: Pick<ExpenseLine, "amount" | "paidBy">[],
): Calculation {
  const earned = earnings.reduce((sum, e) => sum + toCents(e.amount), 0);
  const spentBy = (name: string) =>
    expenses
      .filter((x) => x.paidBy === name)
      .reduce((sum, x) => sum + toCents(x.amount), 0);

  const expensesCaf = spentBy("Caf");
  const expensesGosho = spentBy("Gosho");
  const fee = earnings.length * CLEANING_FEE * 100;

  // An odd cent stays with Caf, who holds the money
  const goshoShare = Math.floor(earned / 2);
  const cafShare = earned - goshoShare;

  // Rounded toward zero, so an odd cent stays with whoever has to pay
  const settlement = Math.trunc((expensesGosho - expensesCaf) / 2);

  const caf = {
    share: cafShare,
    settlement: -settlement,
    fee: -fee,
    total: cafShare - settlement - fee,
  };
  const gosho = {
    share: goshoShare,
    settlement,
    fee,
    total: goshoShare + settlement + fee,
  };

  return {
    bookings: earnings.length,
    earnings: earned,
    expenses: expensesCaf + expensesGosho,
    expensesCaf,
    expensesGosho,
    fee,
    settlement,
    caf,
    gosho,
    transfer: gosho.total,
  };
}

export const formatCents = (cents: number) => (cents / 100).toFixed(2);
