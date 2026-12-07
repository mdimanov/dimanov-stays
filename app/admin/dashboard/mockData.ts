// Sample numbers so the dashboard layout can be reviewed before Expenses and
// Bookings exist. Replace with real queries once those pages are wired up.

export const PROPERTY_KEYS = ["delux", "downtown"] as const;
export type PropertyKey = (typeof PROPERTY_KEYS)[number];
export type Selection = "all" | PropertyKey;

export const CHANNEL_KEYS = ["Booking", "Airbnb", "Host"] as const;
export const EXPENSE_CATEGORY_KEYS = [
  "cleaning",
  "platformFees",
  "utilities",
  "maintenance",
  "supplies",
  "taxes",
] as const;

// Shares follow the key lists above, and each list adds up to 1
const MOCK: Record<
  PropertyKey,
  {
    earnings: number[];
    expenses: number[];
    occupancy: number[]; // %
    channelShares: number[];
    categoryShares: number[];
  }
> = {
  delux: {
    earnings: [
      1100, 1000, 1400, 1700, 2100, 2800, 3600, 3800, 2500, 1750, 1250, 1650,
    ],
    expenses: [560, 510, 640, 720, 850, 1090, 1350, 1390, 1010, 760, 580, 710],
    occupancy: [52, 48, 58, 64, 72, 84, 93, 95, 78, 66, 55, 61],
    channelShares: [0.55, 0.35, 0.1],
    categoryShares: [0.27, 0.22, 0.18, 0.15, 0.1, 0.08],
  },
  downtown: {
    earnings: [
      750, 720, 980, 1210, 1550, 2020, 2640, 2780, 1810, 1270, 890, 1220,
    ],
    expenses: [420, 380, 480, 530, 630, 800, 1000, 1020, 750, 560, 430, 530],
    occupancy: [45, 42, 51, 60, 69, 81, 90, 92, 74, 60, 48, 57],
    channelShares: [0.47, 0.43, 0.1],
    categoryShares: [0.3, 0.22, 0.17, 0.12, 0.11, 0.08],
  },
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

const sumByMonth = (series: number[][]) =>
  series[0].map((_, i) => sum(series.map((s) => s[i])));

// Splits a total by share; the last part absorbs rounding so the parts add up exactly
function splitTotal(total: number, shares: number[]): number[] {
  let remaining = total;
  return shares.map((share, i) => {
    const value =
      i === shares.length - 1 ? remaining : Math.round(total * share);
    remaining -= value;
    return value;
  });
}

// "all" combines both properties; occupancy is averaged instead of added
export function getMockStats(selection: Selection) {
  const keys: readonly PropertyKey[] =
    selection === "all" ? PROPERTY_KEYS : [selection];
  const data = keys.map((key) => MOCK[key]);

  const earnings = sumByMonth(data.map((d) => d.earnings));
  const expenses = sumByMonth(data.map((d) => d.expenses));
  const occupancy = sumByMonth(data.map((d) => d.occupancy)).map(
    (v) => v / data.length,
  );

  const channelSplits = data.map((d) =>
    splitTotal(sum(d.earnings), d.channelShares),
  );
  const categorySplits = data.map((d) =>
    splitTotal(sum(d.expenses), d.categoryShares),
  );

  const totalEarnings = sum(earnings);
  const totalExpenses = sum(expenses);
  const profit = totalEarnings - totalExpenses;

  return {
    earnings,
    expenses,
    occupancy,
    channels: CHANNEL_KEYS.map((key, i) => ({
      key,
      value: sum(channelSplits.map((s) => s[i])),
    })),
    categories: EXPENSE_CATEGORY_KEYS.map((key, i) => ({
      key,
      value: sum(categorySplits.map((s) => s[i])),
    })),
    totals: {
      earnings: totalEarnings,
      expenses: totalExpenses,
      profit,
      margin: (profit / totalEarnings) * 100,
      occupancy: sum(occupancy) / occupancy.length,
    },
  };
}
