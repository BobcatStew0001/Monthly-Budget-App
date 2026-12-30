import { AuthRequest, AuthUser, NewRecoveryCode } from '../types/login';
import { api } from './api';

// The server answers a login by setting a cookie, which the browser sends with every later call.
export const login = (request: AuthRequest) => api<AuthUser>('POST', 'auth/login', request);
export const register = (request: AuthRequest) => api<NewRecoveryCode>('POST', 'auth/register', request);
export const logout = () => api<void>('POST', 'auth/logout');

export const resetPassword = (username: string, recoveryCode: string, newPassword: string) =>
  api<NewRecoveryCode>('POST', 'auth/reset', { username, recoveryCode, newPassword });
export const changePassword = (currentPassword: string, newPassword: string) =>
  api<void>('PUT', 'auth/password', { currentPassword, newPassword });
export const createRecoveryCode = (password: string) =>
  api<{ recoveryCode: string }>('POST', 'auth/recovery-code', { password });

// Returns the logged-in user, or null if nobody is logged in.
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    return await api<AuthUser>('GET', 'auth/me');
  } catch {
    return null;
  }
}
