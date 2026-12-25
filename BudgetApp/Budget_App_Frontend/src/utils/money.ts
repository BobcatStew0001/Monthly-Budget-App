// Yearly occurrences divided by 12, because months aren't exactly four weeks long:
// treating biweekly pay as "twice a month" would miss two paychecks a year.
const TIMES_PER_YEAR: Record<string, number> = {
  Daily: 365,
  Weekly: 52,
  BiWeekly: 26,
  SemiMonthly: 24,
  Monthly: 12,
  Quarterly: 4,
  Yearly: 1,
  Annually: 1,
};

interface RecurringEntry {
  amount: number;
  frequency: string;
}

// An unknown frequency counts as monthly so the entry still shows up in the totals.
export function toMonthly({ amount, frequency }: RecurringEntry): number {
  return (amount * (TIMES_PER_YEAR[frequency] ?? 12)) / 12;
}

// Adds the exact values and leaves rounding to formatMoney, so rounding errors don't pile up.
export function sumMonthly(entries: RecurringEntry[]): number {
  return entries.reduce((sum, entry) => sum + toMonthly(entry), 0);
}

export function formatMoney(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    // Whole amounts stay short ($4,500), but cents always show both digits ($2,166.70).
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rounded);
}
