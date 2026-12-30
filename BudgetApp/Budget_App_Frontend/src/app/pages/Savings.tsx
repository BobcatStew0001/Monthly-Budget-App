import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../components/ui/button';
import { EntryActions } from '../components/EntryActions';
import { DateField, FormModal, MoneyField, SelectField, TextField } from '../components/Form';
import { Empty, ErrorText, PageHeader, Panel, StatCard, StatCards, Table, View, ViewSwitch } from '../components/Page';
import { useLoad } from '../../hooks/useLoad';
import { useMonth } from '../../hooks/useMonth';
import {
  createDeposit, createSaving, deleteDeposit, deleteSaving, getSavings, getSavingsMonth, updateDeposit, updateSaving,
} from '../../services/savingService';
import { Deposit, Saving, SavingsMonth } from '../../types/saving';
import { defaultDate, formatDate, formatFullDate, monthName, monthOf } from '../../utils/dates';
import { formatMoney, FREQUENCIES, frequencyLabel, parseAmount } from '../../utils/money';

const categoryOptions = [
  { value: '18', label: 'Savings' },
  { value: '19', label: 'Investments' },
  { value: '20', label: 'Emergency' },
  { value: '21', label: 'Retirement' },
  { value: '22', label: 'Other Savings' },
];
const priorityOptions = ['High', 'Medium', 'Low'].map((value) => ({ value, label: value }));

const goalName = (goal: Saving) => goal.goalName || `Goal #${goal.id}`;

// goalId starts the form on a certain goal. deposit opens it to change one.
type EditingDeposit = { goalId?: number; deposit?: Deposit } | null;

export function Savings() {
  const { month, setMonth } = useMonth();
  const [view, setView] = useState<View>('month');
  const [editingDeposit, setEditingDeposit] = useState<EditingDeposit>(null);
  const [editingGoal, setEditingGoal] = useState<Saving | 'new' | null>(null);

  const { data, error, reload } = useLoad(async () => {
    const [goals, savingsMonth] = await Promise.all([getSavings(), getSavingsMonth(month)]);
    return { goals, savingsMonth };
  }, [month]);

  if (!data) return <ErrorText>{error}</ErrorText>;

  const { goals, savingsMonth } = data;
  const canDeposit = view === 'month' && goals.length > 0;

  // Follow a deposit to its own month, so it doesn't seem to disappear after saving.
  const afterDepositSaved = async (date: string) => {
    if (monthOf(date) !== month) setMonth(monthOf(date));
    else await reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Savings"
        subtitle={view === 'month' ? `What you planned to save and what you put in for ${monthName(month)}` : 'Your goals and how much goes in each month'}>
        <ViewSwitch view={view} onChange={setView} />
        <Button size="lg" className="font-semibold" onClick={() => (canDeposit ? setEditingDeposit({}) : setEditingGoal('new'))}>
          <Plus /> {canDeposit ? 'Deposit' : 'Goal'}
        </Button>
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      {view === 'month'
        ? <ThisMonth month={month} goals={goals} savingsMonth={savingsMonth} onEdit={setEditingDeposit} onChange={reload} />
        : <Plan goals={goals} onEdit={setEditingGoal} onChange={reload} />}

      {editingDeposit && (
        <DepositForm editing={editingDeposit} goals={goals} month={month}
          onSaved={afterDepositSaved} onClose={() => setEditingDeposit(null)} />
      )}
      {editingGoal && (
        <GoalForm goal={editingGoal === 'new' ? null : editingGoal} onSaved={reload} onClose={() => setEditingGoal(null)} />
      )}
    </div>
  );
}

function ThisMonth({ month, goals, savingsMonth, onEdit, onChange }: {
  month: string; goals: Saving[]; savingsMonth: SavingsMonth;
  onEdit: (editing: EditingDeposit) => void; onChange: () => Promise<void>;
}) {
  const { deposits, planned } = savingsMonth;
  const putInto = (goalId: number) =>
    deposits.filter((deposit) => deposit.savingId === goalId).reduce((sum, deposit) => sum + deposit.amount, 0);

  const totalPlanned = Object.values(planned).reduce((sum, amount) => sum + amount, 0);
  const totalPutIn = deposits.reduce((sum, deposit) => sum + deposit.amount, 0);
  const short = totalPlanned - totalPutIn;

  if (goals.length === 0 && deposits.length === 0) {
    return <Panel title="No goals yet"><Empty>Use + Goal to add something you're saving for.</Empty></Panel>;
  }

  return (
    <>
      <StatCards>
        <StatCard main label="Put in this month" value={formatMoney(totalPutIn)} note={`of ${formatMoney(totalPlanned)} planned`} />
        <StatCard label={short >= 0 ? 'Left to reach your plan' : 'Above your plan'} value={formatMoney(Math.abs(short))}
          note="Next month starts with your full plan" />
        <StatCard label="Total saved" value={formatMoney(goals.reduce((sum, goal) => sum + goal.balance, 0))}
          note={goals.length === 1 ? 'in 1 goal' : `across ${goals.length} goals`} />
      </StatCards>

      <div className="grid gap-6 md:grid-cols-2">
        {goals.map((goal) => {
          const plan = planned[goal.id] ?? 0;
          const putIn = putInto(goal.id);
          const percent = goal.targetAmount > 0 ? Math.min(Math.max((goal.balance / goal.targetAmount) * 100, 0), 100) : null;
          return (
            <Panel key={goal.id} title={goalName(goal)} subtitle={goal.deadline ? `Goal date ${formatFullDate(goal.deadline)}` : undefined}
              actions={<Button className="font-semibold" onClick={() => onEdit({ goalId: goal.id })}>Add deposit</Button>}>
              <dl className="mb-4 grid grid-cols-3 gap-3 tabular-nums">
                <Figure label="Planned" value={plan} />
                <Figure label="Put in" value={putIn} />
                <Figure label={putIn > plan ? 'Extra' : 'Still to go'} value={Math.abs(plan - putIn)} />
              </dl>
              {percent !== null && (
                <div role="img" aria-label={`${Math.floor(percent)}% of the goal`} className="h-3 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-chart-4" style={{ width: `${percent}%` }} />
                </div>
              )}
              <p className="mt-2 text-sm text-muted-foreground">
                <b className="text-foreground">{formatMoney(goal.balance)}</b> saved
                {percent !== null && ` of ${formatMoney(goal.targetAmount)} (${Math.floor(percent)}%)`}
              </p>
            </Panel>
          );
        })}
      </div>

      <Panel title={`${monthName(month)} deposits`} subtitle="Goal balances add up from these, so you never update them by hand.">
        {deposits.length === 0 ? <Empty>Nothing put in yet this month.</Empty> : (
          <Table minWidth="min-w-[480px]"
            columns={[{ label: 'Goal', width: 'w-[42%]' }, { label: 'Date', width: 'w-[24%]' }, { label: 'Amount' }, { label: '' }]}
            footer={deposits.length > 1 && <tr><th scope="row">Total</th><td /><td>{formatMoney(totalPutIn)}</td><td /></tr>}>
            {deposits.map((deposit) => {
              const name = deposit.goalName || `Goal #${deposit.savingId}`;
              return (
                <tr key={deposit.id}>
                  <th scope="row">{name}</th>
                  <td>{formatDate(deposit.date)}</td>
                  <td className="font-bold">{formatMoney(deposit.amount)}{deposit.amount < 0 && ' taken out'}</td>
                  <td>
                    <EntryActions name={`${name}, ${formatDate(deposit.date)}`}
                      // Deposits into a goal that was removed can still be deleted, but not edited.
                      onEdit={goals.some((goal) => goal.id === deposit.savingId) ? () => onEdit({ deposit }) : undefined}
                      onDelete={async () => { await deleteDeposit(deposit.id); await onChange(); }} />
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
    </>
  );
}

const Figure = ({ label, value }: { label: string; value: number }) => (
  <div>
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="text-xl font-bold">{formatMoney(value)}</dd>
  </div>
);

function Plan({ goals, onEdit, onChange }: {
  goals: Saving[]; onEdit: (goal: Saving) => void; onChange: () => Promise<void>;
}) {
  return (
    <Panel title="Savings goals" subtitle="Changes apply to this month and later. Past months stay the same.">
      {goals.length === 0 ? <Empty>Use + Goal to add something you're saving for.</Empty> : (
        <Table minWidth="min-w-[760px]" columns={[
          { label: 'Goal', width: 'w-[26%]' }, { label: 'Put in' }, { label: 'Repeats' }, { label: 'Target' },
          { label: 'Starting amount' }, { label: 'Priority' }, { label: '' },
        ]}>
          {goals.map((goal) => (
            <tr key={goal.id}>
              <th scope="row">{goalName(goal)}</th>
              <td className="font-bold">{formatMoney(goal.amount)}</td>
              <td>{frequencyLabel(goal.frequency)}</td>
              <td>{goal.targetAmount > 0 ? formatMoney(goal.targetAmount) : '-'}</td>
              <td>{formatMoney(goal.currentAmount)}</td>
              <td>{goal.priority ?? '-'}</td>
              <td>
                <EntryActions name={goalName(goal)} onEdit={() => onEdit(goal)}
                  deleteMessage="It comes out of your plan from this month on. Deposits you already made stay in past months."
                  onDelete={async () => { await deleteSaving(goal.id); await onChange(); }} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Panel>
  );
}

function DepositForm({ editing, goals, month, onSaved, onClose }: {
  editing: NonNullable<EditingDeposit>; goals: Saving[]; month: string;
  onSaved: (date: string) => Promise<void>; onClose: () => void;
}) {
  const { deposit } = editing;
  const [type, setType] = useState(deposit && deposit.amount < 0 ? 'out' : 'in');
  const [savingId, setSavingId] = useState(String(deposit?.savingId ?? editing.goalId ?? goals[0].id));
  const [amount, setAmount] = useState(deposit ? String(Math.abs(deposit.amount)) : '');
  const [date, setDate] = useState(deposit?.date ?? defaultDate(month));

  const handleSubmit = async () => {
    const value = parseAmount(amount);
    if (value === null || value <= 0) throw new Error('Enter an amount above $0.');

    const entry = { savingId: Number(savingId), amount: type === 'out' ? -value : value, date };
    await (deposit ? updateDeposit(deposit.id, entry) : createDeposit(entry));
    await onSaved(date);
  };

  return (
    <FormModal title={deposit ? 'Edit Deposit' : 'Add Deposit'} onSubmit={handleSubmit} onClose={onClose}>
      <SelectField label="Goal" value={savingId} onChange={setSavingId}
        options={goals.map((goal) => ({ value: String(goal.id), label: goalName(goal) }))} />
      <SelectField label="Putting in or taking out?" value={type} onChange={setType}
        options={[{ value: 'in', label: 'Putting money in' }, { value: 'out', label: 'Taking money out' }]} />
      <MoneyField label="Amount" value={amount} onChange={setAmount} />
      <DateField label="Date" value={date} onChange={setDate} />
    </FormModal>
  );
}

function GoalForm({ goal, onSaved, onClose }: { goal: Saving | null; onSaved: () => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(goal?.goalName ?? '');
  const [categoryId, setCategoryId] = useState(String(goal?.categoryId ?? 18));
  const [amount, setAmount] = useState(String(goal?.amount ?? ''));
  const [frequency, setFrequency] = useState(goal?.frequency ?? 'Monthly');
  const [target, setTarget] = useState(goal && goal.targetAmount > 0 ? String(goal.targetAmount) : '');
  const [starting, setStarting] = useState(goal && goal.currentAmount > 0 ? String(goal.currentAmount) : '');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [priority, setPriority] = useState(goal?.priority ?? 'Medium');

  const handleSubmit = async () => {
    const entry = {
      goalName: name.trim(), categoryId: Number(categoryId), amount: parseAmount(amount) ?? 0, frequency,
      targetAmount: parseAmount(target) ?? 0, currentAmount: parseAmount(starting) ?? 0, deadline, priority,
    };
    await (goal ? updateSaving(goal.id, entry) : createSaving(entry));
    await onSaved();
  };

  return (
    <FormModal title={goal ? 'Edit Goal' : 'Add Goal'} onSubmit={handleSubmit} onClose={onClose}>
      <TextField label="Name" value={name} onChange={setName} placeholder="e.g. Emergency fund" required />
      <div className="grid grid-cols-2 gap-3">
        <MoneyField label="Plan to put in" value={amount} onChange={setAmount} />
        <SelectField label="Repeats" value={frequency} onChange={setFrequency} options={FREQUENCIES} />
        <MoneyField label="Target (optional)" value={target} onChange={setTarget} required={false} />
        <MoneyField label="Already saved" value={starting} onChange={setStarting} required={false} />
        <SelectField label="Category" value={categoryId} onChange={setCategoryId} options={categoryOptions} />
        <SelectField label="Priority" value={priority} onChange={setPriority} options={priorityOptions} />
      </div>
      <DateField label="Goal date (optional)" value={deadline} onChange={setDeadline} required={false} />
    </FormModal>
  );
}
