import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMonth } from '../../hooks/useMonth';
import { addMonths, currentMonth, formatMonth } from '../../utils/dates';

export function MonthPicker() {
  const { month, setMonth } = useMonth();
  const isNow = month === currentMonth();
  // Far enough to plan ahead, but not so far that you get lost.
  const isLast = month >= addMonths(currentMonth(), 12);

  const arrow = 'flex h-11 w-11 items-center justify-center rounded-lg hover:bg-accent disabled:opacity-40';

  return (
    <div className="flex items-center rounded-lg bg-secondary">
      <button type="button" aria-label="Previous month" className={arrow} onClick={() => setMonth(addMonths(month, -1))}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => setMonth(currentMonth())}
        title={isNow ? undefined : 'Back to this month'}
        className={`min-w-36 whitespace-nowrap text-center font-bold ${isNow ? 'cursor-default' : 'text-primary underline underline-offset-4'}`}
      >
        <span aria-live="polite">{formatMonth(month)}</span>
      </button>
      <button type="button" aria-label="Next month" className={arrow} disabled={isLast} onClick={() => setMonth(addMonths(month, 1))}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
