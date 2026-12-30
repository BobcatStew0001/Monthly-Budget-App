import { Income, Paycheck } from '../types/income';
import { api } from './api';

type NewPaycheck = Omit<Paycheck, 'id' | 'isOneTime'>;

// The monthly plan
export const getIncomes = () => api<Income[]>('GET', 'income');
export const createIncome = (income: Omit<Income, 'id'>) => api<Income>('POST', 'income', income);
export const updateIncome = (id: number, income: Omit<Income, 'id'>) => api<Income>('PUT', `income/${id}`, income);
export const deleteIncome = (id: number) => api<void>('DELETE', `income/${id}`);

// One month
export const getPaychecks = (month: string) => api<Paycheck[]>('GET', `paycheck?month=${month}`);
export const createPaycheck = (paycheck: NewPaycheck) => api<Paycheck>('POST', 'paycheck', paycheck);
export const updatePaycheck = (id: number, paycheck: NewPaycheck) => api<Paycheck>('PUT', `paycheck/${id}`, paycheck);
export const deletePaycheck = (id: number) => api<void>('DELETE', `paycheck/${id}`);
