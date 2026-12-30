import { KeyboardEvent, useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Button } from '../components/ui/button';
import { CategoryBars, fromFirstUsedMonth, MonthChart } from '../components/Charts';
import { EntryActions } from '../components/EntryActions';
import { DateField, FormModal, FormNote, MoneyField, SelectField, TextField } from '../components/Form';
import { Difference, Empty, ErrorText, PageHeader, Panel, StatCard, StatCards, Table, View, ViewSwitch } from '../components/Page';
import { useLoad } from '../../hooks/useLoad';
import { useMonth } from '../../hooks/useMonth';
import { getHistory } from '../../services/budgetService';
import {
  createExpense, createOneTimeExpense, deleteExpense, getBills, getExpenses, removeBill, setBillActual, setBillPaid,
  updateExpense, updateOneTimeExpense,
} from '../../services/expenseService';
import { MonthHistory } from '../../types/budget';
import { Bill, Expense } from '../../types/expense';
import { categoryName, EXPENSE_CATEGORIES, EXPENSE_GROUPS, totalsByGroup } from '../../utils/categories';
import { defaultDate, formatDate, formatFullDate, monthName, monthOf, ordinal } from '../../utils/dates';
import { formatMoney, FREQUENCIES, frequencyLabel, parseAmount } from '../../utils/money';

const OTHER = 19;
const categoryOptions = [...EXPENSE_CATEGORIES]
  .sort((a, b) => (a.id === OTHER ? 1 : b.id === OTHER ? -1 : a.name.localeCompare(b.name)))
  .map((category) => ({ value: String(category.id), label: category.name }));

const dayOptions = [
  { value: '', label: 'No set date' },
  ...Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: ordinal(i + 1) })),
];
const monthOptions = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1), label: monthName(`2000-${String(i + 1).padStart(2, '0')}`),
}));

const chartSeries = EXPENSE_GROUPS.map((group) => ({ key: group.name, name: group.name, color: group.color }));

const isWeekly = (frequency: string) => frequency === 'Weekly' || frequency === 'BiWeekly';

// What the form is open for: something new, a bill in the plan, or a one-time expense.
type Editing = { kind: 'new' } | { kind: 'plan'; expense: Expense } | { kind: 'one-time'; bill: Bill } | null;

export function Expenses() {
  const { month, setMonth } = useMonth();
  const [view, setView] = useState<View>('month');
  const [editing, setEditing] = useState<Editing>(null);

  const { data, error, reload } = useLoad(async () => {
    const [plan, bills, history] = await Promise.all([getExpenses(), getBills(month), getHistory(month, 6)]);
    return { plan, bills, history };
  }, [month]);

  if (!data) return <ErrorText>{error}</ErrorText>;

  // Follow a one-time expense to its own month, so it doesn't seem to disappear after saving.
  const afterSaved = async (date?: string) => {
    if (date && monthOf(date) !== month) setMonth(monthOf(date));
    else await reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Expenses"
        subtitle={view === 'month' ? `What you planned and what you really spent in ${monthName(month)}` : 'The regular bills that fill in every new month'}>
        <ViewSwitch view={view} onChange={setView} />
        <Button size="lg" className="font-semibold" onClick={() => setEditing({ kind: 'new' })}><Plus /> Expense</Button>
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      {view === 'month'
        ? <ThisMonth month={month} bills={data.bills} history={data.history} onChange={reload}
            onEdit={(bill) => setEditing({ kind: 'one-time', bill })} />
        : <Plan plan={data.plan} onChange={reload} onEdit={(expense) => setEditing({ kind: 'plan', expense })} />}

      {editing && <ExpenseForm editing={editing} month={month} onSaved={afterSaved} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ThisMonth({ month, bills, history, onEdit, onChange }: {
  month: string; bills: Bill[]; history: MonthHistory[]; onEdit: (bill: Bill) => void; onChange: () => Promise<void>;
}) {
  const recurring = bills.filter((bill) => !bill.isOneTime);
  const oneTime = bills.filter((bill) => bill.isOneTime);
  const sum = (list: Bill[], amount: (bill: Bill) => number) => list.reduce((total, bill) => total + amount(bill), 0);

  const spent = sum(bills, (bill) => bill.actual ?? 0);
  const planned = sum(recurring, (bill) => bill.planned);
  const unpaid = bills.filter((bill) => bill.stillToPay > 0);

  const groups = totalsByGroup(history[history.length - 1].expensesByCategory);
  const groupItems = EXPENSE_GROUPS.filter((group) => groups[group.name] > 0)
    .map((group) => ({ name: group.name, color: group.color, amount: groups[group.name] }));

  const chartData = fromFirstUsedMonth(history, (m) => m.expenses > 0).map((m) => {
    const totals = totalsByGroup(m.expensesByCategory);
    return { month: m.month, ...Object.fromEntries(EXPENSE_GROUPS.map((group) => [group.name, totals[group.name] ?? 0])) };
  });

  return (
    <>
      <StatCards>
        <StatCard main label="Spent so far" value={formatMoney(spent)} note={`of ${formatMoney(planned)} planned`} />
        <StatCard label="Still to pay" value={formatMoney(sum(unpaid, (bill) => bill.stillToPay))}
          note={unpaid.length === 1 ? '1 bill left this month' : `${unpaid.length} bills left this month`} />
        <StatCard label="One-time expenses" value={formatMoney(sum(oneTime, (bill) => bill.actual ?? 0))} note="Not part of your plan" />
      </StatCards>

      <Panel title="Recurring bills" subtitle="Filled in from your Monthly Plan. Change the actual amount if a bill came in different.">
        {recurring.length === 0 ? <Empty>No recurring bills this month. Use + Expense to add one.</Empty> : (
          <BillTable bills={recurring} month={month} onChange={onChange}
            footer={
              <tr>
                <th scope="row">Total</th><td />
                <td>{formatMoney(planned)}</td>
                <td className="pl-6!">{formatMoney(sum(recurring, (bill) => bill.actual ?? 0))}</td>
                <td><Difference value={sum(recurring, differenceOf)} /></td><td /><td />
              </tr>
            } />
        )}
      </Panel>

      <Panel title="One-time expenses" subtitle={`Only count in ${monthName(month)} and never carry over to the next month.`}>
        {oneTime.length === 0 ? <Empty>No one-time expenses this month.</Empty>
          : <BillTable bills={oneTime} month={month} onEdit={onEdit} onChange={onChange} />}
      </Panel>

      {spent > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={`${monthName(month)} by category`} subtitle={`Where the ${formatMoney(spent)} went.`}>
            <CategoryBars items={groupItems} />
          </Panel>
          <Panel title="Spending by month" subtitle="Up to the last six months, by category.">
            <MonthChart data={chartData} series={chartSeries} stacked height={240} />
          </Panel>
        </div>
      )}
    </>
  );
}

// Compares only once a bill is paid, or already over. Halfway through the month, "under" doesn't mean anything yet.
function differenceOf(bill: Bill): number {
  if (bill.actual === null) return 0;
  if (bill.isOneTime) return -bill.actual;
  const difference = bill.planned - bill.actual;
  return bill.paid || difference < 0 ? difference : 0;
}

function BillTable({ bills, month, footer, onEdit, onChange }: {
  bills: Bill[]; month: string; footer?: React.ReactNode; onEdit?: (bill: Bill) => void; onChange: () => Promise<void>;
}) {
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    }
    await onChange();
  };

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <Table minWidth="min-w-[820px]" footer={footer}
        columns={[
          { label: 'Expense', width: 'w-[25%]' }, { label: 'Category', width: 'w-[17%]' }, { label: 'Planned', width: 'w-[12%]' },
          { label: 'Actual', width: 'w-[15%]' }, { label: 'Difference', width: 'w-[12%]' }, { label: 'Status', width: 'w-[12%]' }, { label: '' },
        ]}>
        {bills.map((bill) => (
          <tr key={bill.id}>
            <th scope="row">
              {bill.name}
              {bill.dueDate && (
                <span className="block text-sm font-normal text-muted-foreground">
                  {bill.isOneTime ? '' : 'Due '}{formatDate(bill.dueDate)}
                </span>
              )}
            </th>
            <td>{categoryName(bill.categoryId)}</td>
            {/* An unpaid one-time expense shows its amount here, so it isn't just a row of dashes. */}
            <td>{bill.isOneTime && bill.paid ? '-' : formatMoney(bill.planned)}</td>
            <td>
              {bill.isOneTime
                ? <span className="font-bold">{bill.actual === null ? '-' : formatMoney(bill.actual)}</span>
                : <ActualInput bill={bill} onSave={(actual) => run(() => setBillActual(bill.id, actual))} />}
            </td>
            <td><Difference value={differenceOf(bill)} /></td>
            <td><PaidButton bill={bill} onChange={(paid) => run(() => setBillPaid(bill.id, paid))} /></td>
            <td>
              <EntryActions name={bill.name} onEdit={onEdit && (() => onEdit(bill))}
                deleteMessage={bill.isOneTime ? undefined
                  : `It will only be removed from ${monthName(month)}. To stop it for good, remove it from your Monthly Plan.`}
                onDelete={async () => { await removeBill(bill.id); await onChange(); }} />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function PaidButton({ bill, onChange }: { bill: Bill; onChange: (paid: boolean) => void }) {
  if (!bill.paid) {
    return <Button className="font-semibold" aria-label={`Mark ${bill.name} paid`} onClick={() => onChange(true)}>Mark paid</Button>;
  }
  return (
    <button type="button" title="Click to undo" aria-label={`${bill.name} is paid. Click to undo.`} onClick={() => onChange(false)}
      className="flex items-center gap-1.5 rounded-lg py-1 font-semibold text-good hover:underline">
      <Check className="h-4 w-4" strokeWidth={3} /> Paid
    </button>
  );
}

// An amount you can type right in the table. Saves when you press Enter or click away.
function ActualInput({ bill, onSave }: { bill: Bill; onSave: (actual: number | null) => void }) {
  const saved = bill.actual === null ? '' : String(bill.actual);
  const [text, setText] = useState(saved);

  // Show the new amount when it changes elsewhere, like after Mark paid.
  useEffect(() => setText(saved), [saved]);

  const save = () => {
    const amount = parseAmount(text);
    if (amount !== null && amount < 0) setText(saved);
    else if (amount !== bill.actual) onSave(amount);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur();
    if (event.key === 'Escape') setText(saved);
  };

  return (
    <div className="relative w-28">
      <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
      <input type="number" inputMode="decimal" min="0" step="0.01" aria-label={`Actual amount for ${bill.name}`}
        value={text} placeholder="-" onChange={(event) => setText(event.target.value)} onBlur={save} onKeyDown={handleKey}
        className="w-full rounded-lg border border-border bg-transparent py-1.5 pl-6 pr-2 font-bold [appearance:textfield]
          hover:border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-inner-spin-button]:appearance-none" />
    </div>
  );
}

function Plan({ plan, onEdit, onChange }: { plan: Expense[]; onEdit: (expense: Expense) => void; onChange: () => Promise<void> }) {
  const [error, setError] = useState('');
  const timesPerYear: Record<string, number> = { Weekly: 52, BiWeekly: 26, Yearly: 1 };
  const yearly = plan.filter((expense) => expense.frequency === 'Yearly');
  const perMonth = (list: Expense[]) =>
    list.reduce((total, expense) => total + (expense.amount * (timesPerYear[expense.frequency] ?? 12)) / 12, 0);

  const saveDueDay = async (expense: Expense, dueDay: string) => {
    setError('');
    try {
      await updateExpense(expense.id, { ...expense, dueDay: dueDay ? Number(dueDay) : null });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the due date.');
    }
    await onChange();
  };

  return (
    <>
      <StatCards>
        <StatCard main label="Planned each month" value={formatMoney(perMonth(plan.filter((e) => e.frequency !== 'Yearly')))}
          note="Weekly bills are averaged" />
        <StatCard label="Bills in your plan" value={String(plan.length)}
          note={`${plan.filter((e) => !e.dueDay && !isWeekly(e.frequency)).length} without a due date`} />
        <StatCard label="Set aside for yearly bills" value={formatMoney(perMonth(yearly))} note="a month, on top of your monthly bills" />
      </StatCards>

      <Panel title="Recurring bills" subtitle="Changes apply to this month and later. Past months and bills already paid stay the same.">
        <ErrorText>{error}</ErrorText>
        {plan.length === 0 ? <Empty>No bills yet. Use + Expense to add your first one.</Empty> : (
          <Table minWidth="min-w-[760px]" columns={[
            { label: 'Bill', width: 'w-[26%]' }, { label: 'Category', width: 'w-[20%]' }, { label: 'Amount', width: 'w-[13%]' },
            { label: 'Repeats', width: 'w-[14%]' }, { label: 'Due' }, { label: '' },
          ]}>
            {plan.map((expense) => (
              <tr key={expense.id}>
                <th scope="row">{expense.description || `Expense #${expense.id}`}</th>
                <td>{categoryName(expense.categoryId)}</td>
                <td className="font-bold">{formatMoney(expense.amount)}</td>
                <td>{frequencyLabel(expense.frequency)}</td>
                <td>
                  {expense.frequency === 'Monthly' ? (
                    <select aria-label={`Due date for ${expense.description}`} value={expense.dueDay ?? ''}
                      onChange={(event) => saveDueDay(expense, event.target.value)}
                      className={`rounded-lg border border-input bg-input-background px-2 py-1.5 focus:outline-none
                        focus-visible:ring-2 focus-visible:ring-ring ${expense.dueDay ? '' : 'text-muted-foreground'}`}>
                      {dayOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.value ? option.label : 'Add due date'}</option>
                      ))}
                    </select>
                  ) : describeDue(expense)}
                </td>
                <td>
                  <EntryActions name={expense.description} onEdit={() => onEdit(expense)}
                    deleteMessage="It comes out of your plan from this month on. Past months and payments you already made stay."
                    onDelete={async () => { await deleteExpense(expense.id); await onChange(); }} />
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

function describeDue(expense: Expense): string {
  if (isWeekly(expense.frequency)) return expense.date ? `From ${formatFullDate(expense.date)}` : '-';
  if (!expense.dueMonth) return expense.date ? formatDate(expense.date) : '-';
  const name = monthOptions[expense.dueMonth - 1].label;
  return expense.dueDay ? `${name} ${expense.dueDay}` : name;
}

function ExpenseForm({ editing, month, onSaved, onClose }: {
  editing: NonNullable<Editing>; month: string; onSaved: (date?: string) => Promise<void>; onClose: () => void;
}) {
  const expense = editing.kind === 'plan' ? editing.expense : null;
  const bill = editing.kind === 'one-time' ? editing.bill : null;

  const [type, setType] = useState(bill ? 'one-time' : 'recurring');
  const [name, setName] = useState(expense?.description ?? bill?.name ?? '');
  const [categoryId, setCategoryId] = useState(String(expense?.categoryId ?? bill?.categoryId ?? OTHER));
  const [amount, setAmount] = useState(String(expense?.amount ?? bill?.planned ?? ''));
  const [frequency, setFrequency] = useState(expense?.frequency ?? 'Monthly');
  const [dueDay, setDueDay] = useState(String(expense?.dueDay ?? ''));
  const [dueMonth, setDueMonth] = useState(String(expense?.dueMonth ?? Number(month.slice(5))));
  const [date, setDate] = useState(expense?.date ?? bill?.dueDate ?? defaultDate(month));

  const handleSubmit = async () => {
    const value = parseAmount(amount);
    if (value === null || value < 0) throw new Error('Enter an amount.');

    const shared = { categoryId: Number(categoryId), amount: value };
    if (type === 'one-time') {
      const entry = { ...shared, name: name.trim(), date };
      await (bill ? updateOneTimeExpense(bill.id, entry) : createOneTimeExpense(entry));
      await onSaved(date);
      return;
    }

    const entry = {
      ...shared,
      description: name.trim(),
      frequency,
      date: isWeekly(frequency) ? date : null,
      dueDay: isWeekly(frequency) || !dueDay ? null : Number(dueDay),
      dueMonth: frequency === 'Yearly' ? Number(dueMonth) : null,
    };
    await (expense ? updateExpense(expense.id, entry) : createExpense(entry));
    await onSaved();
  };

  return (
    <FormModal title={editing.kind === 'new' ? 'Add Expense' : 'Edit Expense'} onSubmit={handleSubmit} onClose={onClose}>
      <TextField label="Name" value={name} onChange={setName} placeholder="e.g. Music streaming" required />
      <SelectField label="Category" value={categoryId} onChange={setCategoryId} options={categoryOptions} />
      <MoneyField label="Amount" value={amount} onChange={setAmount} />
      {editing.kind === 'new' && (
        <SelectField label="Recurring or one time?" value={type} onChange={setType}
          options={[{ value: 'recurring', label: 'Recurring' }, { value: 'one-time', label: 'One time' }]} />
      )}

      {type === 'one-time' ? (
        <>
          <DateField label="Date" value={date} onChange={setDate} />
          {!bill && <FormNote>Goes under One-time expenses and only counts in {monthName(date || month)}.</FormNote>}
        </>
      ) : (
        <>
          <SelectField label="Repeats" value={frequency} onChange={setFrequency} options={FREQUENCIES} />
          {isWeekly(frequency) && <DateField label="First due date" value={date} onChange={setDate} />}
          {frequency === 'Yearly' && <SelectField label="Month due" value={dueMonth} onChange={setDueMonth} options={monthOptions} />}
          {!isWeekly(frequency) && <SelectField label="Day due" value={dueDay} onChange={setDueDay} options={dayOptions} />}
          {!expense && <FormNote>Goes in your Monthly Plan and fills in each time it is due.</FormNote>}
        </>
      )}
    </FormModal>
  );
}
