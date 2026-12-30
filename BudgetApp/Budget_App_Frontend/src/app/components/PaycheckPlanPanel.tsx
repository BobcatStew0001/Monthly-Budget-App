import { Bill } from '../../types/expense';
import { PaycheckPlan, PayPeriod } from '../../types/budget';
import { formatDate } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { Empty, Panel } from './Page';

// Shows which bills each paycheck has to cover before the next one arrives.
export function PaycheckPlanPanel({ plan, month }: { plan: PaycheckPlan; month: string }) {
  const year = month.slice(0, 4);
  const { periods, beforeFirstPayday, billsWithoutDueDate } = plan;

  return (
    <Panel title="Bills by paycheck" subtitle="What each paycheck needs to cover before the next one arrives.">
      {periods.length === 0 ? (
        <Empty>Add a paycheck, or a payday to an income source in the Income plan, to see this.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {periods.map((period) => <PeriodCard key={period.payday} period={period} year={year} />)}
        </div>
      )}

      {beforeFirstPayday.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Due before the first paycheck here: {beforeFirstPayday.map((bill) => `${bill.name} (${formatDate(bill.dueDate!, year)})`).join(', ')}.
        </p>
      )}
      {billsWithoutDueDate > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          {billsWithoutDueDate === 1 ? '1 bill has' : `${billsWithoutDueDate} bills have`} no due date, so{' '}
          {billsWithoutDueDate === 1 ? "it isn't" : "they aren't"} included. You can add due dates in the Expenses plan.
        </p>
      )}
    </Panel>
  );
}

function PeriodCard({ period, year }: { period: PayPeriod; year: string }) {
  const isShort = period.left < 0;
  return (
    <div className="flex flex-col rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">
            {formatDate(period.payday, year)}{period.endDate && ` to ${formatDate(period.endDate, year)}`}
          </h3>
          <p className="text-sm text-muted-foreground">{period.received ? 'Received' : 'Expected'}</p>
        </div>
        <p className="font-bold tabular-nums">{formatMoney(period.amount)}</p>
      </div>

      <ul className="my-3 flex-1 space-y-1 border-y py-3 text-sm">
        {period.bills.length === 0 && <li className="text-muted-foreground">No bills due</li>}
        {period.bills.map((bill) => (
          <li key={bill.id} className="flex justify-between gap-3">
            <span>
              {bill.name}{' '}
              <span className="text-muted-foreground">
                {formatDate(bill.dueDate!, year)}{bill.paid && ', paid'}
              </span>
            </span>
            <span className="tabular-nums">{formatMoney(costOf(bill))}</span>
          </li>
        ))}
      </ul>

      <p className="flex justify-between gap-3 font-bold">
        <span>{isShort ? 'Short by' : 'Left after bills'}</span>
        <span className={`tabular-nums ${isShort ? 'text-bad' : 'text-good'}`}>{formatMoney(Math.abs(period.left))}</span>
      </p>
    </div>
  );
}

// Matches how the server adds up a pay period.
const costOf = (bill: Bill) => (bill.paid ? bill.actual ?? 0 : Math.max(bill.planned, bill.actual ?? 0));
