import { Deposit, Saving, SavingsMonth } from '../types/saving';
import { api } from './api';

type NewSaving = Omit<Saving, 'id' | 'balance'>;
type NewDeposit = Omit<Deposit, 'id' | 'goalName'>;

// The monthly plan
export const getSavings = () => api<Saving[]>('GET', 'saving');
export const createSaving = (saving: NewSaving) => api<Saving>('POST', 'saving', saving);
export const updateSaving = (id: number, saving: NewSaving) => api<Saving>('PUT', `saving/${id}`, saving);
export const deleteSaving = (id: number) => api<void>('DELETE', `saving/${id}`);

// One month
export const getSavingsMonth = (month: string) => api<SavingsMonth>('GET', `deposit?month=${month}`);
export const createDeposit = (deposit: NewDeposit) => api<Deposit>('POST', 'deposit', deposit);
export const updateDeposit = (id: number, deposit: NewDeposit) => api<Deposit>('PUT', `deposit/${id}`, deposit);
export const deleteDeposit = (id: number) => api<void>('DELETE', `deposit/${id}`);
