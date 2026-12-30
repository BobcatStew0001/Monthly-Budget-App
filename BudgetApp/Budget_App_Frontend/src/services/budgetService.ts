import { MonthHistory, MonthSummary, PaycheckPlan } from '../types/budget';
import { api } from './api';

export const getSummary = (month: string) => api<MonthSummary>('GET', `budget/${month}`);
export const getHistory = (month: string, count: number) =>
  api<MonthHistory[]>('GET', `budget/${month}/history?count=${count}`);
export const getPaycheckPlan = (month: string) => api<PaycheckPlan>('GET', `budget/${month}/paychecks`);
export const setCarryover = (month: string, accept: boolean) =>
  api<MonthSummary>('PUT', `budget/${month}/carryover`, { accept });
export const clearCarryover = (month: string) => api<void>('DELETE', `budget/${month}/carryover`);
