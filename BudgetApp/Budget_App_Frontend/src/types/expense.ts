// A recurring bill in the monthly plan.
export interface Expense {
  id: number;
  description: string;
  amount: number;
  frequency: string;
  categoryId: number;
  // The first due date. Only weekly and biweekly bills use it.
  date: string | null;
  // Day of the month (1-31), and the month (1-12) for yearly bills.
  dueDay: number | null;
  dueMonth: number | null;
}

// One expense in one month: a recurring bill, or a one-time expense.
export interface Bill {
  id: number;
  month: string;
  name: string;
  categoryId: number;
  dueDate: string | null;
  planned: number;
  actual: number | null;
  paid: boolean;
  isOneTime: boolean;
  stillToPay: number;
}

export interface OneTimeExpense {
  name: string;
  categoryId: number;
  amount: number;
  date: string;
}
