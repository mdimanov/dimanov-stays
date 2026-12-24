"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAdminAccessCode } from "@/app/admin/AdminContext";
import AdminTitle from "@/app/admin/AdminTitle";
import { useAdminT } from "@/app/admin/translations";
import { DashboardSkeleton } from "@/components/AdminSkeletons";
import { useLang } from "@/app/context/LangContext";
import {
  BarList,
  DonutChart,
  GroupedBarChart,
  Legend,
  LineChart,
} from "@/app/admin/dashboard/charts";
import {
  availableYears,
  computeStats,
  earningsIn,
  PROPERTY_KEYS,
  type Selection,
} from "@/app/admin/dashboard/stats";
import {
  average,
  calcNights,
  netAvgStayPrice,
  type Earning,
} from "@/lib/earnings";
import type { Expense } from "@/lib/expenses";

const CHANNEL_COLORS = {
  Booking: "sky",
  Airbnb: "rose",
  Host: "brand",
} as const;

function Card({
  title,
  className = "",
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5 ${className}`}
    >
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const PROPERTY_COLORS = { delux: "amber", downtown: "blue" } as const;
const DOT_CLASSES = { amber: "bg-amber-500", blue: "bg-blue-500" } as const;

type CompareRow = {
  label: string;
  cells: string[];
  best: number; // index of the better cell, -1 for none
};

// Index of the better value, or -1 when it can't be told (missing data or a tie)
function bestIndex(
  values: (number | null | undefined)[],
  higherIsBetter: boolean,
) {
  const numbers = values.filter((v): v is number => typeof v === "number");
  if (numbers.length < values.length) return -1;
  const best = higherIsBetter ? Math.max(...numbers) : Math.min(...numbers);
  return numbers.every((v) => v === best) ? -1 : values.indexOf(best);
}

// One column per property, with the better value of each row highlighted
function ComparisonTable({
  columns,
  rows,
}: {
  columns: { key: keyof typeof PROPERTY_COLORS; label: string }[];
  rows: CompareRow[];
}) {
  const t = useAdminT();

  return (
    <table className="w-full min-w-[28rem] text-sm">
      <thead>
        <tr className="text-left text-muted">
          <th className="pb-2 font-medium">{t.compareMetric}</th>
          {columns.map((c) => (
            <th
              key={c.key}
              className="pb-2 pl-4 text-right font-medium whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  aria-hidden
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_CLASSES[PROPERTY_COLORS[c.key]]}`}
                />
                {c.label}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-t border-line">
            <td className="py-2.5 text-foreground">{row.label}</td>
            {row.cells.map((cell, i) => (
              <td
                key={i}
                className={`py-2.5 pl-4 text-right whitespace-nowrap ${
                  row.best === i ? "font-bold text-brand" : "text-foreground"
                }`}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function DashboardPage() {
  const accessCode = useAdminAccessCode();
  const t = useAdminT();
  const { lang } = useLang();
  const [selection, setSelection] = useState<Selection>("all");
  const [year, setYear] = useState(() => new Date().getFullYear());
  // undefined = still loading, null = failed to load
  const [earnings, setEarnings] = useState<Earning[] | null | undefined>(
    undefined,
  );
  const [expenses, setExpenses] = useState<Expense[] | null | undefined>(
    undefined,
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadEarnings = async () => {
      try {
        const res = await fetch("/api/earnings", {
          headers: { "x-access-code": accessCode },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load earnings");

        const data: Earning[] = await res.json();
        setEarnings(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setEarnings(null);
      }
    };

    loadEarnings();
    return () => controller.abort();
  }, [accessCode]);

  useEffect(() => {
    const controller = new AbortController();

    const loadExpenses = async () => {
      try {
        const res = await fetch("/api/expenses", {
          headers: { "x-access-code": accessCode },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load expenses");

        const data: Expense[] = await res.json();
        setExpenses(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error(err);
        setExpenses(null);
      }
    };

    loadExpenses();
    return () => controller.abort();
  }, [accessCode]);

  if (!earnings || !expenses) {
    const failed = earnings === null || expenses === null;
    return (
      <div>
        <div className="mb-6">
          <AdminTitle page="dashboard" />
        </div>
        {failed ? (
          <p role="alert" className="text-sm text-red-600">
            {t.genericError}
          </p>
        ) : (
          <DashboardSkeleton />
        )}
      </div>
    );
  }

  const money = (value: number, digits = 0) =>
    new Intl.NumberFormat(lang === "bg" ? "bg-BG" : "en-IE", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const percent = (value: number) => `${Math.round(value)}%`;
  // Short euro labels for the vertical axis
  const moneyTick = (n: number) => `€${n >= 1000 ? `${n / 1000}k` : n}`;

  const monthLabels = t.months.map((m) => m.slice(0, 3));

  const propertyLabel = { delux: t.propDelux, downtown: t.propDowntown };
  // Shorter labels let the switcher and the year fit on one row on phones
  const selectionOptions: {
    value: Selection;
    label: string;
    shortLabel: string;
    tinyLabel: string;
  }[] = [
    {
      value: "all",
      label: t.allProperties,
      shortLabel: t.all,
      tinyLabel: t.all,
    },
    ...PROPERTY_KEYS.map((key) => ({
      value: key,
      label: propertyLabel[key],
      shortLabel: key === "delux" ? "Delux" : "Downtown",
      tinyLabel: key === "delux" ? "D1" : "D2",
    })),
  ];

  const yearOptions = availableYears(earnings, expenses);
  const showValue = (
    value: number | null | undefined,
    format: (n: number) => string,
  ) => (value == null ? "—" : format(value));
  const money2 = (value: number) => money(value, 2);

  // Earnings rows of one property in the selected year
  const earningsOf = (key: Selection) => earningsIn(earnings, key, year);
  const stayPriceFor = (sel: Selection) =>
    netAvgStayPrice(earningsOf(sel), year);

  const stats = computeStats(earnings, expenses, selection, year);
  const avgMonthlyProfit = stats.totals.profit / 12;
  const occupancyKeys = selection === "all" ? PROPERTY_KEYS : [selection];
  const compare = PROPERTY_KEYS.filter(
    (key) => selection === "all" || key === selection,
  ).map((key) => ({
    key,
    label: propertyLabel[key],
    stats: computeStats(earnings, expenses, key, year),
    stayPrice: stayPriceFor(key),
    earnings: earningsOf(key),
  }));

  const compareRow = (
    label: string,
    values: (number | null | undefined)[],
    format: (n: number) => string,
    higherIsBetter: boolean,
  ): CompareRow => ({
    label,
    cells: values.map((v) => showValue(v, format)),
    best: bestIndex(values, higherIsBetter),
  });

  // Values calculated from the Earnings table; "…" / "—" while loading / failed
  const fromEarnings = (
    rows: Earning[] | null | undefined,
    calc: (rows: Earning[]) => number | null,
  ) => (rows === undefined || rows === null ? rows : calc(rows));

  const compareRows: CompareRow[] = [
    compareRow(
      t.earnings,
      compare.map((c) => c.stats.totals.earnings),
      money,
      true,
    ),
    compareRow(
      t.expenses,
      compare.map((c) => c.stats.totals.expenses),
      money,
      false,
    ),
    compareRow(
      t.kpiProfit,
      compare.map((c) => c.stats.totals.profit),
      money,
      true,
    ),
    compareRow(
      t.kpiAvgMonthlyProfit,
      compare.map((c) => c.stats.totals.profit / 12),
      money,
      true,
    ),
    compareRow(
      t.kpiStayPrice,
      compare.map((c) => c.stayPrice),
      money2,
      true,
    ),
  ];

  const stayLengthBuckets = [
    { label: "2", test: (n: number) => n === 2 },
    { label: "3", test: (n: number) => n === 3 },
    { label: "4–6", test: (n: number) => n >= 4 && n <= 6 },
    { label: "7+", test: (n: number) => n >= 7 },
  ];
  const stayLengthItems = stayLengthBuckets.map((bucket) => ({
    label: `${bucket.label} ${t.nightsUnit}`,
    value: earningsOf(selection).filter((e) => {
      const nights = calcNights(
        e.period,
        /^\d{4}/.test(e.date) ? Number(e.date.slice(0, 4)) : year,
      );
      return nights !== null && bucket.test(nights);
    }).length,
  }));

  const categoryItems = stats.categories
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((c) => ({
      label: t.expenseCategoryLabels[c.key],
      value: c.value,
    }));

  // Best month by profit, among months that have any data
  const bestMonth = (c: (typeof compare)[number]) => {
    const profit = c.stats.earnings.map((v, i) => v - c.stats.expenses[i]);
    const months = profit.map((_, i) => i).filter((i) => c.stats.active[i]);
    if (months.length === 0) return "—";

    const picked = months.reduce((a, b) => (profit[b] > profit[a] ? b : a));
    return t.months[picked];
  };

  const metricRows: CompareRow[] = [
    compareRow(
      t.hlBookings,
      compare.map((c) =>
        fromEarnings(
          c.earnings,
          (rows) => rows.filter((e) => e.amount !== null).length,
        ),
      ),
      (n) => String(n),
      true,
    ),
    compareRow(
      t.hlNights,
      compare.map((c) => c.stats.totals.nights),
      (n) => String(n),
      true,
    ),
    compareRow(
      t.hlAvgBooking,
      compare.map((c) =>
        fromEarnings(c.earnings, (rows) => average(rows.map((e) => e.amount))),
      ),
      money2,
      true,
    ),
    compareRow(
      t.hlAvgNights,
      compare.map((c) =>
        fromEarnings(c.earnings, (rows) =>
          average(
            rows.map((e) =>
              calcNights(
                e.period,
                /^\d{4}/.test(e.date) ? Number(e.date.slice(0, 4)) : year,
              ),
            ),
          ),
        ),
      ),
      (n) => n.toFixed(1),
      true,
    ),
    {
      label: t.hlBestMonth,
      cells: compare.map((c) => bestMonth(c)),
      best: -1,
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <AdminTitle page="dashboard" />
      </div>

      <div className="mb-6 flex items-center gap-2 sm:flex-wrap sm:gap-3">
        <div
          role="group"
          aria-label={t.colProperty}
          className="flex min-w-0 flex-1 gap-1 rounded-xl border border-line bg-surface p-1 sm:inline-flex sm:max-w-full sm:flex-none sm:flex-wrap"
        >
          {selectionOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={selection === option.value}
              onClick={() => setSelection(option.value)}
              className={`min-w-0 flex-1 cursor-pointer rounded-lg px-2 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-4 sm:text-sm ${
                selection === option.value
                  ? "bg-brand text-brand-contrast"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              <span className="min-[400px]:hidden">{option.tinyLabel}</span>
              <span className="hidden min-[400px]:inline sm:hidden">
                {option.shortLabel}
              </span>
              <span className="hidden sm:inline">{option.label}</span>
            </button>
          ))}
        </div>

        <select
          aria-label={t.dashYear}
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="shrink-0 cursor-pointer rounded-xl border border-line bg-surface px-2 py-2.5 text-sm font-semibold text-foreground focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none sm:ml-auto sm:px-3"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label={t.earnings} value={money(stats.totals.earnings)} />
        <Kpi label={t.expenses} value={money(stats.totals.expenses)} />
        <Kpi
          label={t.kpiProfit}
          value={money(stats.totals.profit)}
          hint={t.profitMargin(stats.totals.margin.toFixed(0))}
        />
        <Kpi
          label={t.kpiAvgMonthlyProfit}
          value={showValue(avgMonthlyProfit, money)}
        />
        <Kpi label={t.kpiOccupancy} value={percent(stats.totals.occupancy)} />
        <Kpi
          label={t.kpiStayPrice}
          value={showValue(stayPriceFor(selection), money2)}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title={t.chartMonthly} className="xl:col-span-2">
          <Legend
            items={[
              { label: t.earnings, color: "green" },
              { label: t.expenses, color: "red" },
            ]}
          />
          <GroupedBarChart
            ariaLabel={t.chartMonthly}
            labels={monthLabels}
            format={money}
            formatTick={moneyTick}
            series={[
              { label: t.earnings, values: stats.earnings, color: "green" },
              { label: t.expenses, values: stats.expenses, color: "red" },
            ]}
          />
        </Card>

        <Card title={t.highlightsTitle}>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ComparisonTable
              columns={compare}
              rows={[...compareRows, ...metricRows]}
            />
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={t.chartOccupancy}>
          <Legend
            items={occupancyKeys.map((key) => ({
              label: propertyLabel[key],
              color: PROPERTY_COLORS[key],
            }))}
          />
          <LineChart
            ariaLabel={t.chartOccupancy}
            labels={monthLabels}
            format={percent}
            series={occupancyKeys.map((key) => ({
              label: propertyLabel[key],
              values: computeStats(earnings, expenses, key, year).occupancy,
              color: PROPERTY_COLORS[key],
            }))}
          />
        </Card>

        <Card title={t.chartCompareMonthly}>
          <Legend
            items={compare.map((c) => ({
              label: propertyLabel[c.key],
              color: PROPERTY_COLORS[c.key],
            }))}
          />
          <GroupedBarChart
            ariaLabel={t.chartCompareMonthly}
            labels={monthLabels}
            format={money}
            formatTick={moneyTick}
            series={compare.map((c) => ({
              label: propertyLabel[c.key],
              values: c.stats.earnings,
              color: PROPERTY_COLORS[c.key],
            }))}
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-4">
        <Card title={t.chartAvgNight} className="xl:col-span-2">
          <Legend
            items={compare.map((c) => ({
              label: propertyLabel[c.key],
              color: PROPERTY_COLORS[c.key],
            }))}
          />
          <GroupedBarChart
            ariaLabel={t.chartAvgNight}
            avgLine
            labels={monthLabels}
            format={money}
            formatTick={moneyTick}
            series={compare.map((c) => ({
              label: propertyLabel[c.key],
              values: c.stats.avgNight,
              color: PROPERTY_COLORS[c.key],
            }))}
          />
        </Card>

        <div className="flex flex-col gap-4">
          <Card title={t.chartStayLength} className="flex-1">
            <BarList format={(n) => String(n)} items={stayLengthItems} />
          </Card>

          <Card title={t.chartChannels} className="flex-1">
            <DonutChart
              ariaLabel={t.chartChannels}
              centerLabel={t.total}
              format={money}
              segments={stats.channels.map((c) => ({
                label: c.key,
                value: c.value,
                color: CHANNEL_COLORS[c.key],
              }))}
            />
          </Card>
        </div>

        <Card title={t.chartCategories}>
          {categoryItems.length === 0 ? (
            <p className="text-sm text-muted">{t.noDataYear}</p>
          ) : (
            <BarList format={money} items={categoryItems} />
          )}
        </Card>
      </div>
    </div>
  );
}
