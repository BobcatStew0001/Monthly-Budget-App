import { BackupFile, BackupStatus } from '../types/backup';
import { api } from './api';

export const getBackupStatus = () => api<BackupStatus>('GET', 'backup');
export const setBackupFolder = (folder: string) => api<void>('PUT', 'backup/folder', { folder });
export const browseForFolder = () => api<{ folder: string | null }>('POST', 'backup/browse');
export const backUpNow = () => api<BackupFile>('POST', 'backup');
export const restoreBackup = (fileName: string) => api<void>('POST', 'backup/restore', { fileName });
