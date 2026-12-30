// Where money comes from, like a job. Part of the monthly plan.
export interface Income {
  id: number;
  source: string;
  // What to expect each payday. 0 when it's unknown.
  amount: number;
  frequency: string;
  categoryId: number;
  // Any one payday. The app counts the others from it.
  date: string | null;
}

// Money that arrived.
export interface Paycheck {
  id: number;
  // The income source, or null for one-time income.
  incomeId: number | null;
  source: string;
  amount: number;
  date: string;
  isOneTime: boolean;
}
