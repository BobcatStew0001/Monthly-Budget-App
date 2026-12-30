// The ids match what is already saved in the database, so never renumber them. Add new ones at the end.
// "group" is what the charts use: more than about seven colors can't be told apart.
interface Category {
  id: number;
  name: string;
  group: string;
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: 9, name: 'Mortgage/Rent', group: 'Housing' },
  { id: 12, name: 'Credit Card', group: 'Other' },
  { id: 10, name: 'Car Insurance', group: 'Transportation' },
  { id: 24, name: 'Clothing', group: 'Family' },
  { id: 23, name: 'Dining Out', group: 'Food' },
  { id: 18, name: 'Education', group: 'Family' },
  { id: 4, name: 'Electricity', group: 'Utilities' },
  { id: 8, name: 'Entertainment', group: 'Other' },
  { id: 6, name: 'Groceries', group: 'Food' },
  { id: 14, name: 'Home Association', group: 'Housing' },
  { id: 11, name: 'Home Insurance', group: 'Housing' },
  { id: 16, name: 'Internet', group: 'Utilities' },
  { id: 21, name: 'Kids', group: 'Family' },
  { id: 22, name: 'Medical', group: 'Other' },
  { id: 17, name: 'Phone', group: 'Utilities' },
  { id: 15, name: 'Property Tax', group: 'Housing' },
  { id: 13, name: 'Solid Waste', group: 'Utilities' },
  { id: 20, name: 'Subscriptions', group: 'Subscriptions' },
  { id: 7, name: 'Transportation', group: 'Transportation' },
  { id: 5, name: 'Water', group: 'Utilities' },
  { id: 19, name: 'Other Expense', group: 'Other' },
];

// Each group keeps its color in every chart and every month.
export const EXPENSE_GROUPS = [
  { name: 'Housing', color: 'var(--chart-1)' },
  { name: 'Food', color: 'var(--chart-2)' },
  { name: 'Utilities', color: 'var(--chart-3)' },
  { name: 'Subscriptions', color: 'var(--chart-4)' },
  { name: 'Family', color: 'var(--chart-5)' },
  { name: 'Transportation', color: 'var(--chart-6)' },
  { name: 'Other', color: 'var(--chart-other)' },
];

const byId = new Map(EXPENSE_CATEGORIES.map((category) => [category.id, category]));

export const categoryName = (id: number) => byId.get(id)?.name ?? 'Other Expense';

// Adds up { categoryId: amount } into { group name: amount }.
export function totalsByGroup(byCategory: Record<string, number>): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const [id, amount] of Object.entries(byCategory)) {
    const group = byId.get(Number(id))?.group ?? 'Other';
    totals[group] = (totals[group] ?? 0) + amount;
  }
  return totals;
}
