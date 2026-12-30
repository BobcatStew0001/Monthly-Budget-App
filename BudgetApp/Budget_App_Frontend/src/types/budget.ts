import { Bill } from './expense';

export interface MonthSummary {
  month: string;
  incomePlanned: number;
  incomeActual: number;
  expensesPlanned: number;
  expensesActual: number;
  savingsPlanned: number;
  savingsActual: number;
  stillToPay: number;
  stillToSave: number;
  // Leftover brought in from last month. null = not answered yet.
  carryover: number | null;
  // What last month ended with. null = nothing to ask about.
  previousLeftover: number | null;
  moneyLeft: number;
  safeToSpend: number;
}

export interface MonthHistory {
  month: string;
  paychecks: number;
  oneTimeIncome: number;
  expectedIncome: number;
  expenses: number;
  savings: number;
  expensesByCategory: Record<string, number>;
}

export interface PayPeriod {
  payday: string;
  endDate: string | null;
  received: boolean;
  amount: number;
  bills: Bill[];
  billsTotal: number;
  left: number;
}

export interface PaycheckPlan {
  periods: PayPeriod[];
  beforeFirstPayday: Bill[];
  billsWithoutDueDate: number;
}
