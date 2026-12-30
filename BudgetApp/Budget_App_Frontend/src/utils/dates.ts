// Dates travel as plain text like "2026-12-24", and months like "2026-12".
//
// Don't use new Date("2026-12-24") on them. JavaScript reads that as midnight in London,
// which is still the evening of the 23rd in the United States, so the date shows one day early.
// For the same reason, toISOString() gives tomorrow's date in the evening.

const pad = (value: number) => String(value).padStart(2, '0');

const toText = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Built from separate numbers, so it's midnight right here instead of in London.
function toLocalDate(text: string): Date {
  const [year, month, day = 1] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const today = () => toText(new Date());
export const currentMonth = () => today().slice(0, 7);
export const monthOf = (date: string) => date.slice(0, 7);

export function addMonths(month: string, count: number): string {
  const date = toLocalDate(month);
  date.setMonth(date.getMonth() + count);
  return toText(date).slice(0, 7);
}

// "Dec 24", or "Jan 6, 2027" when the year isn't the one being looked at.
export function formatDate(date: string, shownYear?: string): string {
  const showYear = shownYear !== undefined && date.slice(0, 4) !== shownYear;
  return toLocalDate(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: showYear ? 'numeric' : undefined,
  });
}

export const formatFullDate = (date: string) =>
  toLocalDate(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// "December 2026"
export const formatMonth = (month: string) =>
  toLocalDate(month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

// "December"
export const monthName = (month: string) => toLocalDate(month).toLocaleDateString('en-US', { month: 'long' });

// "Dec", for chart labels
export const shortMonth = (month: string) => toLocalDate(month).toLocaleDateString('en-US', { month: 'short' });

// 1 -> "1st", 22 -> "22nd"
export function ordinal(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;
  return `${day}${['th', 'st', 'nd', 'rd'][day % 10] ?? 'th'}`;
}

// The date a form starts with: today, or the 1st when looking at a different month.
export const defaultDate = (month: string) => (month === currentMonth() ? today() : `${month}-01`);
