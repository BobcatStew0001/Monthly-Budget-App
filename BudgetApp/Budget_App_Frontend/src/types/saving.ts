// A savings goal. "amount" is what the plan says to put in.
export interface Saving {
  id: number;
  goalName: string;
  amount: number;
  frequency: string;
  categoryId: number;
  targetAmount: number;
  // What was already saved when the goal was added.
  currentAmount: number;
  deadline: string | null;
  priority: string | null;
  // The starting amount plus every deposit. Worked out by the server.
  balance: number;
}

// Money put into a goal. Withdrawals are negative.
export interface Deposit {
  id: number;
  savingId: number;
  amount: number;
  date: string;
  goalName: string | null;
}

export interface SavingsMonth {
  deposits: Deposit[];
  // The plan as it was in this month, by goal id.
  planned: Record<string, number>;
}
