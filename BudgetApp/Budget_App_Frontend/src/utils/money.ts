export function formatMoney(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    // Whole amounts stay short ($4,500), but cents always show both digits ($2,166.70).
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rounded === 0 ? 0 : rounded); // turns -0 into 0
}

// "+$10", "-$35", or "-" when there is no difference.
export function formatDifference(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return '-';
  return `${rounded > 0 ? '+' : '-'}${formatMoney(Math.abs(rounded))}`;
}

// Number inputs give text. Returns null for anything that isn't a usable amount.
export function parseAmount(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}

export const FREQUENCIES = [
  { value: 'Weekly', label: 'Weekly' },
  { value: 'BiWeekly', label: 'Every 2 weeks' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Yearly', label: 'Yearly' },
];

export const frequencyLabel = (value: string) =>
  FREQUENCIES.find((frequency) => frequency.value === value)?.label ?? value;
