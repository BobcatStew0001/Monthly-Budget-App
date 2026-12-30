import { Bill, Expense, OneTimeExpense } from '../types/expense';
import { api } from './api';

// The monthly plan
export const getExpenses = () => api<Expense[]>('GET', 'expense');
export const createExpense = (expense: Omit<Expense, 'id'>) => api<Expense>('POST', 'expense', expense);
export const updateExpense = (id: number, expense: Omit<Expense, 'id'>) => api<Expense>('PUT', `expense/${id}`, expense);
export const deleteExpense = (id: number) => api<void>('DELETE', `expense/${id}`);

// One month
export const getBills = (month: string) => api<Bill[]>('GET', `bill?month=${month}`);
export const createOneTimeExpense = (expense: OneTimeExpense) => api<Bill>('POST', 'bill', expense);
export const updateOneTimeExpense = (id: number, expense: OneTimeExpense) => api<Bill>('PUT', `bill/${id}`, expense);
export const setBillActual = (id: number, actual: number | null) => api<Bill>('PUT', `bill/${id}/actual`, { actual });
export const setBillPaid = (id: number, paid: boolean) => api<Bill>('PUT', `bill/${id}/paid`, { paid });
export const removeBill = (id: number) => api<void>('DELETE', `bill/${id}`);
