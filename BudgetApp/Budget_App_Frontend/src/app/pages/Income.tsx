import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../components/ui/button';
import { fromFirstUsedMonth, MonthChart } from '../components/Charts';
import { EntryActions } from '../components/EntryActions';
import { DateField, FormModal, FormNote, MoneyField, SelectField, TextField } from '../components/Form';
import { Empty, ErrorText, PageHeader, Panel, StatCard, StatCards, Table, View, ViewSwitch } from '../components/Page';
import { useLoad } from '../../hooks/useLoad';
import { useMonth } from '../../hooks/useMonth';
import { getHistory } from '../../services/budgetService';
import {
  createIncome, createPaycheck, deleteIncome, deletePaycheck, getIncomes, getPaychecks, updateIncome, updatePaycheck,
} from '../../services/incomeService';
import { MonthHistory } from '../../types/budget';
import { Income as IncomeSource, Paycheck } from '../../types/income';
import { addMonths, defaultDate, formatDate, formatFullDate, monthName, monthOf } from '../../utils/dates';
import { formatDifference, formatMoney, FREQUENCIES, frequencyLabel, parseAmount } from '../../utils/money';

const chartSeries = [
  { key: 'paychecks', name: 'Paychecks', color: 'var(--chart-3)' },
  { key: 'oneTimeIncome', name: 'One-time income', color: 'var(--chart-6)' },
];
const expectedLine = { key: 'expectedIncome', name: 'Expected', color: 'var(--foreground)' };

// "new" opens an empty form. An entry opens the form to change it.
type Editing<T> = T | 'new' | null;

export function Income() {
  const { month, setMonth } = useMonth();
  const [view, setView] = useState<View>('month');
  const [editingPaycheck, setEditingPaycheck] = useState<Editing<Paycheck>>(null);
  const [editingSource, setEditingSource] = useState<Editing<IncomeSource>>(null);

  const { data, error, reload } = useLoad(async () => {
    // 13 months: a year of chart, and always the month before to compare with.
    const [sources, paychecks, history] = await Promise.all([getIncomes(), getPaychecks(month), getHistory(month, 13)]);
    return { sources, paychecks, history };
  }, [month]);

  if (!data) return <ErrorText>{error}</ErrorText>;

  // Follow a paycheck to its own month, so it doesn't seem to disappear after saving.
  const afterPaycheckSaved = async (date: string) => {
    if (monthOf(date) !== month) setMonth(monthOf(date));
    else await reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Income"
        subtitle={view === 'month' ? `Everything you were paid in ${monthName(month)}` : 'Where your regular pay comes from'}>
        <ViewSwitch view={view} onChange={setView} />
        <Button size="lg" className="font-semibold"
          onClick={() => (view === 'month' ? setEditingPaycheck('new') : setEditingSource('new'))}>
          <Plus /> {view === 'month' ? 'Income' : 'Income source'}
        </Button>
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      {view === 'month'
        ? <ThisMonth month={month} paychecks={data.paychecks} history={data.history} onEdit={setEditingPaycheck} onChange={reload} />
        : <Plan sources={data.sources} onEdit={setEditingSource} onChange={reload} />}

      {editingPaycheck && (
        <PaycheckForm paycheck={editingPaycheck === 'new' ? null : editingPaycheck} sources={data.sources} month={month}
          onSaved={afterPaycheckSaved} onClose={() => setEditingPaycheck(null)} />
      )}
      {editingSource && (
        <SourceForm source={editingSource === 'new' ? null : editingSource} month={month}
          onSaved={reload} onClose={() => setEditingSource(null)} />
      )}
    </div>
  );
}

function ThisMonth({ month, paychecks, history, onEdit, onChange }: {
  month: string; paychecks: Paycheck[]; history: MonthHistory[];
  onEdit: (paycheck: Paycheck) => void; onChange: () => Promise<void>;
}) {
  const regular = paychecks.filter((paycheck) => !paycheck.isOneTime);
  const oneTime = paychecks.filter((paycheck) => paycheck.isOneTime);
  const total = (list: Paycheck[]) => list.reduce((sum, paycheck) => sum + paycheck.amount, 0);

  const received = total(paychecks);
  const expected = history[history.length - 1].expectedIncome;
  const previous = history[history.length - 2];
  const previousTotal = previous.paychecks + previous.oneTimeIncome;
  const previousName = monthName(addMonths(month, -1));

  const chartData = fromFirstUsedMonth(history.slice(1), (m) => m.paychecks + m.oneTimeIncome > 0)
    .map(({ month, paychecks, oneTimeIncome, expectedIncome }) => ({ month, paychecks, oneTimeIncome, expectedIncome }));

  return (
    <>
      <StatCards>
        <StatCard main label="Received" value={formatMoney(received)}
          note={expected > 0 ? `of about ${formatMoney(expected)} expected` : 'this month'} />
        <StatCard label="Paychecks" value={formatMoney(total(regular))} note={`${regular.length} received`} />
        <StatCard label="One-time income" value={formatMoney(total(oneTime))}
          note={oneTime.length === 1 ? '1 entry' : `${oneTime.length} entries`} />
        <StatCard label={`Compared with ${previousName}`} value={previousTotal > 0 ? formatDifference(received - previousTotal) : '-'}
          note={previousTotal > 0 ? `${previousName} was ${formatMoney(previousTotal)}` : `Nothing recorded in ${previousName}`} />
      </StatCards>

      <Panel title="Paychecks" subtitle="Each paycheck is saved on its own, so nothing gets overwritten.">
        <PaycheckTable paychecks={regular} emptyText="No paychecks yet this month. Add one when you get paid." onEdit={onEdit} onChange={onChange} />
      </Panel>

      <Panel title="One-time income" subtitle="Side jobs, gifts, refunds or anything else that isn't a regular paycheck.">
        <PaycheckTable paychecks={oneTime} emptyText="No one-time income this month." onEdit={onEdit} onChange={onChange} />
      </Panel>

      <Panel title="Income by month" subtitle="Up to the last 12 months.">
        {chartData.some((m) => m.paychecks + m.oneTimeIncome > 0)
          ? <MonthChart data={chartData} series={chartSeries} stacked
              target={chartData.some((m) => m.expectedIncome > 0) ? expectedLine : undefined} />
          : <Empty>Your chart starts with your first paycheck.</Empty>}
      </Panel>
    </>
  );
}

function PaycheckTable({ paychecks, emptyText, onEdit, onChange }: {
  paychecks: Paycheck[]; emptyText: string; onEdit: (paycheck: Paycheck) => void; onChange: () => Promise<void>;
}) {
  if (paychecks.length === 0) return <Empty>{emptyText}</Empty>;

  const total = paychecks.reduce((sum, paycheck) => sum + paycheck.amount, 0);
  return (
    <Table minWidth="min-w-[480px]"
      columns={[{ label: 'Source', width: 'w-[42%]' }, { label: 'Date', width: 'w-[24%]' }, { label: 'Net pay' }, { label: '' }]}
      footer={paychecks.length > 1 && <tr><th scope="row">Total</th><td /><td>{formatMoney(total)}</td><td /></tr>}>
      {paychecks.map((paycheck) => (
        <tr key={paycheck.id}>
          <th scope="row">{paycheck.source}</th>
          <td>{formatDate(paycheck.date)}</td>
          <td className="font-bold">{formatMoney(paycheck.amount)}</td>
          <td>
            <EntryActions name={`${paycheck.source}, ${formatDate(paycheck.date)}`} onEdit={() => onEdit(paycheck)}
              onDelete={async () => { await deletePaycheck(paycheck.id); await onChange(); }} />
          </td>
        </tr>
      ))}
    </Table>
  );
}

function Plan({ sources, onEdit, onChange }: {
  sources: IncomeSource[]; onEdit: (source: IncomeSource) => void; onChange: () => Promise<void>;
}) {
  return (
    <Panel title="Income sources" subtitle="Expected amounts are only a guide. They never count as money you have.">
      {sources.length === 0 ? <Empty>Add your job here, then record each paycheck under This Month.</Empty> : (
        <Table columns={[{ label: 'Source', width: 'w-[30%]' }, { label: 'Expected each payday' }, { label: 'Repeats' }, { label: 'Known payday' }, { label: '' }]}>
          {sources.map((source) => (
            <tr key={source.id}>
              <th scope="row">{source.source || `Income #${source.id}`}</th>
              <td className="font-bold">{source.amount > 0 ? formatMoney(source.amount) : '-'}</td>
              <td>{frequencyLabel(source.frequency)}</td>
              <td>{source.date ? formatFullDate(source.date) : '-'}</td>
              <td>
                <EntryActions name={source.source} onEdit={() => onEdit(source)}
                  deleteMessage="It comes out of your plan from this month on. Paychecks you already recorded stay."
                  onDelete={async () => { await deleteIncome(source.id); await onChange(); }} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Panel>
  );
}

const NEW_SOURCE = 'new';

function PaycheckForm({ paycheck, sources, month, onSaved, onClose }: {
  paycheck: Paycheck | null; sources: IncomeSource[]; month: string;
  onSaved: (date: string) => Promise<void>; onClose: () => void;
}) {
  const [type, setType] = useState(paycheck?.isOneTime ? 'one-time' : 'paycheck');
  const [incomeId, setIncomeId] = useState(String(paycheck?.incomeId ?? sources[0]?.id ?? NEW_SOURCE));
  const [name, setName] = useState(paycheck?.source ?? '');
  const [frequency, setFrequency] = useState('BiWeekly');
  const [date, setDate] = useState(paycheck?.date ?? defaultDate(month));
  const [amount, setAmount] = useState(paycheck ? String(paycheck.amount) : '');

  const isPaycheck = type === 'paycheck';
  const isNewSource = isPaycheck && incomeId === NEW_SOURCE;

  const sourceOptions = sources.map((source) => ({ value: String(source.id), label: source.source || `Income #${source.id}` }));
  // A paycheck can belong to a job that was later removed from the plan.
  if (paycheck?.incomeId && !sources.some((source) => source.id === paycheck.incomeId)) {
    sourceOptions.push({ value: String(paycheck.incomeId), label: paycheck.source });
  }

  const handleSubmit = async () => {
    const value = parseAmount(amount);
    if (value === null || value <= 0) throw new Error('Enter an amount above $0.');

    let sourceId = isPaycheck && !isNewSource ? Number(incomeId) : null;
    if (isNewSource) {
      const source = await createIncome({ source: name.trim(), amount: value, frequency, categoryId: 1, date });
      sourceId = source.id;
      // If saving the paycheck fails next, trying again must not add the job twice.
      setIncomeId(String(source.id));
      sources.push(source);
    }

    const entry = { incomeId: sourceId, source: name.trim(), amount: value, date };
    await (paycheck ? updatePaycheck(paycheck.id, entry) : createPaycheck(entry));
    await onSaved(date);
  };

  return (
    <FormModal title={paycheck ? 'Edit Income' : 'Add Income'} onSubmit={handleSubmit} onClose={onClose}>
      <SelectField label="Paycheck or one time?" value={type} onChange={setType}
        options={[{ value: 'paycheck', label: 'Paycheck' }, { value: 'one-time', label: 'One time' }]} />
      {isPaycheck && (
        <SelectField label="Source" value={incomeId} onChange={(value) => { setIncomeId(value); setName(''); }}
          options={[...sourceOptions, { value: NEW_SOURCE, label: 'Add a new source' }]} />
      )}
      {(!isPaycheck || isNewSource) && (
        <TextField label={isPaycheck ? 'Name of the new source' : 'Source'} value={name} onChange={setName} required
          placeholder={isPaycheck ? 'e.g. Main job' : 'e.g. Side job'} />
      )}
      {isNewSource && <SelectField label="How often are you paid?" value={frequency} onChange={setFrequency} options={FREQUENCIES} />}
      <DateField label="Date" value={date} onChange={setDate} />
      <MoneyField label="Net pay" value={amount} onChange={setAmount} hint="What actually reached your bank." />
      <FormNote>
        {isNewSource ? 'This also adds the source to your Monthly Plan.'
          : isPaycheck ? `Goes under Paychecks for ${monthName(date || month)}.`
          : `Goes under One-time income and only counts in ${monthName(date || month)}.`}
      </FormNote>
    </FormModal>
  );
}

function SourceForm({ source, month, onSaved, onClose }: {
  source: IncomeSource | null; month: string; onSaved: () => Promise<void>; onClose: () => void;
}) {
  const [name, setName] = useState(source?.source ?? '');
  const [amount, setAmount] = useState(source && source.amount > 0 ? String(source.amount) : '');
  const [frequency, setFrequency] = useState(source?.frequency ?? 'BiWeekly');
  const [date, setDate] = useState(source ? source.date ?? '' : defaultDate(month));

  const handleSubmit = async () => {
    const entry = {
      source: name.trim(), amount: parseAmount(amount) ?? 0, frequency, categoryId: source?.categoryId ?? 1, date: date || null,
    };
    await (source ? updateIncome(source.id, entry) : createIncome(entry));
    await onSaved();
  };

  return (
    <FormModal title={source ? 'Edit Income Source' : 'Add Income Source'} onSubmit={handleSubmit} onClose={onClose}>
      <TextField label="Name" value={name} onChange={setName} placeholder="e.g. Main job" required />
      <SelectField label="How often are you paid?" value={frequency} onChange={setFrequency} options={FREQUENCIES} />
      <DateField label="Any payday" value={date} onChange={setDate} required={frequency.endsWith('ekly')}
        hint="A recent or upcoming one. The app works out the rest from it." />
      <MoneyField label="Expected each payday (optional)" value={amount} onChange={setAmount} required={false}
        hint="If your hours change, use a typical or low paycheck." />
    </FormModal>
  );
}
