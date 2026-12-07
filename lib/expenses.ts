export type Expense = {
  id: string;
  date: string; // YYYY-MM-DD or ""
  month: string;
  description: string;
  category: string;
  property?: string; // "delux" | "downtown" | "" (older rows have none)
  amount: number | null;
  paidBy: string;
  accounted?: boolean; // older rows have none
};

// Stored values for the Category select ("" = not chosen); labels live in the translations
export const EXPENSE_CATEGORIES = [
  "accounting",
  "electricity",
  "water",
  "internet",
  "cleaningSupplies",
  "laundry",
  "repairs",
  "household",
  "appliances",
  "furnishings",
  "taxes",
] as const;

export const EXPENSE_PAID_BY = ["Gosho", "Caf"] as const;
export const DEFAULT_PAID_BY = EXPENSE_PAID_BY[0];
