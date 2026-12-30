import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { fromFirstUsedMonth, MonthChart } from '../components/Charts';
import { Difference, Empty, ErrorText, PageHeader, Panel, StatCard, StatCards, Table } from '../components/Page';
import { PaycheckPlanPanel } from '../components/PaycheckPlanPanel';
import { useLoad } from '../../hooks/useLoad';
import { useMonth } from '../../hooks/useMonth';
import { clearCarryover, getHistory, getPaycheckPlan, getSummary, setCarryover } from '../../services/budgetService';
import { getBackupStatus } from '../../services/backupService';
import { getCurrentUser } from '../../services/loginService';
import { MonthSummary } from '../../types/budget';
import { addMonths, currentMonth, monthName } from '../../utils/dates';
import { formatMoney } from '../../utils/money';

const chartSeries = [
  { key: 'income', name: 'Income', color: 'var(--chart-3)' },
  { key: 'expenses', name: 'Expenses', color: 'var(--chart-2)' },
  { key: 'savings', name: 'Savings', color: 'var(--chart-4)' },
];

export function Overview() {
  const { month } = useMonth();
  const { data, error, reload } = useLoad(async () => {
    const [summary, history, paychecks] = await Promise.all([
      getSummary(month), getHistory(month, 6), getPaycheckPlan(month),
    ]);
    return { summary, history, paychecks };
  }, [month]);

  if (!data) return <ErrorText>{error}</ErrorText>;

  const { summary, history, paychecks } = data;
  const name = monthName(summary.month);
  const chartData = fromFirstUsedMonth(history, (m) => m.paychecks + m.oneTimeIncome + m.expenses > 0 || m.savings !== 0)
    .map((m) => ({ month: m.month, income: m.paychecks + m.oneTimeIncome, expenses: m.expenses, savings: m.savings }));

  const isOver = summary.month < currentMonth();
  const plannedLeft = summary.incomePlanned - summary.expensesPlanned - summary.savingsPlanned;

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle={`How ${name} ${isOver ? 'went' : 'is going'} compared with your plan`} />
      <ErrorText>{error}</ErrorText>
      <SetupReminders />
      <Leftover summary={summary} onChange={reload} />

      <StatCards>
        {isOver ? (
          <StatCard main label="Money left" value={formatMoney(summary.moneyLeft)} note={`when ${name} ended`} />
        ) : (
          <SafeToSpend summary={summary} />
        )}
        <StatCard label="Income" value={formatMoney(summary.incomeActual)} note={`${formatMoney(summary.incomePlanned)} expected`} />
        <StatCard label="Expenses" value={formatMoney(summary.expensesActual)} note={`${formatMoney(summary.expensesPlanned)} planned`} />
        <StatCard label="Savings" value={formatMoney(summary.savingsActual)} note={`${formatMoney(summary.savingsPlanned)} planned`} />
      </StatCards>

      <Panel title={`${name}: plan and actual`} subtitle="Money left is income minus expenses and savings.">
        <Table minWidth="min-w-[520px]"
          columns={[{ label: 'Type', width: 'w-[28%]' }, { label: 'Planned' }, { label: 'Actual' }, { label: 'Difference' }]}
          footer={
            <tr>
              <th scope="row">Money left</th>
              <td>{formatMoney(plannedLeft)}</td>
              <td>{formatMoney(summary.moneyLeft)}</td>
              <td><Difference value={summary.moneyLeft - plannedLeft} /></td>
            </tr>
          }>
          <PlanRow label="Income" planned={summary.incomePlanned} actual={summary.incomeActual} />
          {summary.carryover !== null && summary.carryover !== 0 && (
            <PlanRow label={`From ${monthName(addMonths(summary.month, -1))}`} planned={0} actual={summary.carryover} />
          )}
          {/* Spending more than planned is the bad direction, so this difference is flipped. */}
          <PlanRow label="Expenses" planned={summary.expensesPlanned} actual={summary.expensesActual} lowerIsBetter />
          <PlanRow label="Savings" planned={summary.savingsPlanned} actual={summary.savingsActual} />
        </Table>
      </Panel>

      <PaycheckPlanPanel plan={paychecks} month={summary.month} />

      <Panel title="Income, expenses and savings by month" subtitle="What really came in and went out.">
        {chartData.some((m) => m.income || m.expenses || m.savings)
          ? <MonthChart data={chartData} series={chartSeries} />
          : <Empty>Your chart starts once you add a paycheck or pay a bill.</Empty>}
      </Panel>
    </div>
  );
}

// Early in the month the bills are known but most paychecks haven't arrived.
// "$0, and this much still needed" says that better than a big negative number.
function SafeToSpend({ summary }: { summary: MonthSummary }) {
  const { safeToSpend, stillToPay, stillToSave } = summary;
  if (safeToSpend < 0) {
    return <StatCard main label="Safe to spend" value="$0" note={`${formatMoney(-safeToSpend)} still needed for bills and savings`} />;
  }
  const setAside = stillToPay + stillToSave;
  return (
    <StatCard main label="Safe to spend" value={formatMoney(safeToSpend)}
      note={setAside > 0 ? `after ${formatMoney(setAside)} for bills and savings` : 'bills and savings are covered'} />
  );
}

function PlanRow({ label, planned, actual, lowerIsBetter = false }:
  { label: string; planned: number; actual: number; lowerIsBetter?: boolean }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{formatMoney(planned)}</td>
      <td className="font-bold">{formatMoney(actual)}</td>
      <td><Difference value={lowerIsBetter ? planned - actual : actual - planned} /></td>
    </tr>
  );
}

// Asks whether last month's leftover should count this month. Nothing moves without an answer.
function Leftover({ summary, onChange }: { summary: MonthSummary; onChange: () => Promise<void> }) {
  const [error, setError] = useState('');
  const { month, carryover, previousLeftover } = summary;
  if (previousLeftover === null && carryover === null) return null;

  const run = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your answer.');
    }
  };

  const lastMonth = monthName(addMonths(month, -1));
  const thisMonth = monthName(month);

  if (carryover === null) {
    if (previousLeftover === null || previousLeftover === 0) return null;
    const isShort = previousLeftover < 0;
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-primary bg-card px-6 py-4">
        <div>
          <p className="font-bold">
            {lastMonth} ended {isShort ? `${formatMoney(-previousLeftover)} short` : `with ${formatMoney(previousLeftover)} left`}.
          </p>
          <p className="text-sm text-muted-foreground">
            {isShort ? `Take that out of ${thisMonth}?` : `Start ${thisMonth} with it?`}
          </p>
          <ErrorText>{error}</ErrorText>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="lg" onClick={() => run(() => setCarryover(month, false))}>No, start at $0</Button>
          <Button size="lg" onClick={() => run(() => setCarryover(month, true))}>
            {isShort ? 'Yes, take it out' : 'Yes, bring it over'}
          </Button>
        </div>
      </div>
    );
  }

  // Someone may go back and fix last month after answering.
  const hasChanged = carryover !== 0 && previousLeftover !== null && Math.abs(previousLeftover - carryover) >= 0.01;
  return (
    <p className="text-sm text-muted-foreground">
      {carryover === 0 ? `${thisMonth} started at $0.` : `${thisMonth} started with ${formatMoney(carryover)} from ${lastMonth}.`}{' '}
      {hasChanged && (
        <>
          {lastMonth} now ends with {formatMoney(previousLeftover)}.{' '}
          <TextButton onClick={() => run(() => setCarryover(month, true))}>Update</TextButton>{' '}
        </>
      )}
      <TextButton onClick={() => run(() => clearCarryover(month))}>Change</TextButton>
      <ErrorText>{error}</ErrorText>
    </p>
  );
}

const TextButton = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" onClick={onClick} className="text-sm font-medium text-primary underline underline-offset-4">{children}</button>
);

// Points out safety features that are still off, and backups that failed.
function SetupReminders() {
  const [reminders, setReminders] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([getBackupStatus(), getCurrentUser()])
      .then(([backup, user]) => {
        const list: string[] = [];
        if (!backup.folder) list.push('Backups are off. Choose where to save them.');
        else if (backup.lastError) list.push(backup.lastError);
        if (user && !user.hasRecoveryCode) list.push('You have no recovery code, so a forgotten password would lock you out.');
        setReminders(list);
      })
      .catch(() => setReminders([])); // Only a reminder, so it isn't worth an error message.
  }, []);

  if (reminders.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-6 py-4">
      <ul className="space-y-1 text-sm">
        {reminders.map((reminder) => <li key={reminder}>{reminder}</li>)}
      </ul>
      <Link to="/settings" className="font-semibold text-primary underline underline-offset-4">Open Settings</Link>
    </div>
  );
}
