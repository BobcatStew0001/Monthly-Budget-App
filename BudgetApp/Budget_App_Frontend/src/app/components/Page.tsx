import { ReactNode } from 'react';
import { formatDifference } from '../../utils/money';

// The building blocks every page is made of, so they all look the same.

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold leading-tight">{title}</h1>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-4">{children}</div>}
    </div>
  );
}

export function StatCards({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6">{children}</div>;
}

// "main" is the gold card. Use it once per page, for the number that matters most.
export function StatCard({ label, value, note, main = false }:
  { label: string; value: string; note: string; main?: boolean }) {
  const colors = main ? 'bg-primary text-primary-foreground border-primary' : 'bg-card';
  const quiet = main ? '' : 'text-muted-foreground';
  return (
    <div className={`rounded-lg border px-6 py-5 ${colors}`}>
      <p className={`text-sm font-semibold ${quiet}`}>{label}</p>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
      <p className={`text-sm ${quiet}`}>{note}</p>
    </div>
  );
}

export function Panel({ title, subtitle, actions, children }:
  { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border bg-card p-6">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export type View = 'month' | 'plan';

export function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const option = (value: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => onChange(value)}
      className={`rounded-md px-4 py-2 font-semibold transition-colors ${
        view === value ? 'bg-switch-background text-foreground' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex gap-1 rounded-lg bg-secondary p-1">
      {option('month', 'This Month')}
      {option('plan', 'Monthly Plan')}
    </div>
  );
}

// Green when it's in your favor, red when it isn't, and a plain dash for no difference.
export function Difference({ value }: { value: number }) {
  const text = formatDifference(value);
  if (text === '-') return <>-</>;
  return <span className={`font-semibold ${value > 0 ? 'text-good' : 'text-bad'}`}>{text}</span>;
}

export interface Column {
  label: string;
  // Any Tailwind width, like "w-[20%]".
  width?: string;
}

export function Table({ columns, children, footer, minWidth = 'min-w-[640px]' }:
  { columns: Column[]; children: ReactNode; footer?: ReactNode; minWidth?: string }) {
  return (
    // "relative" keeps the hidden "Actions" label from stretching the page in a narrow window.
    <div className="relative overflow-x-auto">
      <table className={`w-full ${minWidth} tabular-nums
        [&_td]:px-3 [&_td]:py-3 [&_th]:px-3 [&_th]:py-3 [&_th]:text-left
        [&_tbody_tr]:border-b [&_tbody_tr:last-child]:border-b-0 [&_tfoot]:border-t [&_tfoot]:font-bold`}>
        <thead>
          <tr className="border-b text-sm text-muted-foreground">
            {columns.map((column, index) => (
              <th key={index} scope="col" className={column.width}>
                {column.label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="py-6 text-center text-muted-foreground">{children}</p>
);

export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <p role="alert" className="text-sm text-bad">{children}</p> : null;
