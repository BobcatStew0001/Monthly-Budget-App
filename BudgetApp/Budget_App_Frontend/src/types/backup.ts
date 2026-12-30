export interface BackupFile {
  name: string;
  savedAt: string;
  sizeInBytes: number;
}

export interface BackupStatus {
  // null until a folder is chosen. Backups are off until then.
  folder: string | null;
  folderFound: boolean;
  suggestedFolder: string;
  lastBackup: string | null;
  lastError: string | null;
  // False when running in a browser during development.
  canBrowse: boolean;
  backups: BackupFile[];
}
