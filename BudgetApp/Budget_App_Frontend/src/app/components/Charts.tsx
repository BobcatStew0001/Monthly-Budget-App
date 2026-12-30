import {
  Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { formatMoney } from '../../utils/money';
import { formatMonth, shortMonth } from '../../utils/dates';

export interface Series {
  key: string;
  name: string;
  color: string;
}

interface MonthChartProps {
  // One row per month: { month: "2026-12", income: 3380, ... }
  data: Record<string, string | number>[];
  series: Series[];
  // Stacked bars show parts of one total. Side-by-side bars compare separate things.
  stacked?: boolean;
  // Drawn as a dashed line on top of the bars.
  target?: Series;
  height?: number;
}

const axis = { stroke: 'var(--muted-foreground)', fontSize: 14, tickLine: false };

export function Legend({ series, target }: { series: Series[]; target?: Series }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      {series.map((item) => (
        <li key={item.key} className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-4 rounded-sm" style={{ background: item.color }} />
          {item.name}
        </li>
      ))}
      {target && (
        <li className="flex items-center gap-2">
          <span aria-hidden className="w-4 border-t-2 border-dashed border-foreground" />
          {target.name}
        </li>
      )}
    </ul>
  );
}

export function MonthChart({ data, series, stacked = false, target, height = 280 }: MonthChartProps) {
  // A line needs at least two months to connect.
  if (data.length < 2) target = undefined;

  return (
    <>
      <Legend series={series} target={target} />
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} barGap={2} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="month" tickFormatter={shortMonth} {...axis} />
          <YAxis width={64} tickFormatter={(value: number) => formatMoney(value)} axisLine={false} {...axis} />
          <Tooltip
            cursor={{ fill: 'var(--accent)', opacity: 0.4 }}
            labelFormatter={(month: string) => formatMonth(month)}
            formatter={(value: number, name: string) => [formatMoney(value), name]}
            contentStyle={{ background: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 8 }}
            itemStyle={{ color: 'var(--foreground)' }}
          />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} isAnimationActive={false}
              stackId={stacked ? 'total' : undefined} barSize={stacked ? 32 : 22}
              radius={stacked ? 0 : [4, 4, 0, 0]}
              // A thin line of background color between stacked pieces keeps them apart.
              stroke={stacked ? 'var(--card)' : undefined} strokeWidth={stacked ? 1 : 0} />
          ))}
          {target && (
            <Line dataKey={target.key} name={target.name} type="step" stroke={target.color} strokeWidth={2}
              strokeDasharray="6 5" dot={false} isAnimationActive={false} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </>
  );
}

// Simple labelled bars, biggest first. Every amount is written out, so nothing depends on color.
export function CategoryBars({ items }: { items: { name: string; amount: number; color: string }[] }) {
  const biggest = Math.max(...items.map((item) => item.amount));
  return (
    <ul className="space-y-3 pt-2">
      {[...items].sort((a, b) => b.amount - a.amount).map((item) => (
        <li key={item.name} className="flex items-center gap-3">
          <span className="w-28 shrink-0 text-sm text-muted-foreground">{item.name}</span>
          <span className="min-w-0 flex-1">
            <span className="block h-5 rounded-r" style={{
              width: `${Math.max((item.amount / biggest) * 100, 1)}%`, background: item.color,
            }} />
          </span>
          <span className="w-24 shrink-0 text-right font-bold tabular-nums">{formatMoney(item.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

// Leaves out the empty months before the user started, but always keeps the newest one.
export function fromFirstUsedMonth<T>(history: T[], isUsed: (month: T) => boolean): T[] {
  const first = history.findIndex(isUsed);
  return first === -1 ? history.slice(-1) : history.slice(first);
}
