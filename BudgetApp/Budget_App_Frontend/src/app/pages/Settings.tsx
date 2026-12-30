import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { TextField } from '../components/Form';
import { Empty, ErrorText, PageHeader, Panel, Table } from '../components/Page';
import { RecoveryCodeBox } from '../components/RecoveryCodeBox';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { useLoad } from '../../hooks/useLoad';
import { backUpNow, browseForFolder, getBackupStatus, restoreBackup, setBackupFolder } from '../../services/backupService';
import { changePassword, createRecoveryCode, getCurrentUser } from '../../services/loginService';
import { BackupFile, BackupStatus } from '../../types/backup';

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');

// Backup times come with a clock time, so unlike plain dates they're safe to read with new Date().
const formatTime = (time: string) =>
  new Date(time).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function Settings() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Backups, your password and your recovery code" />
      <Backups />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChangePassword />
        <Recovery />
      </div>
    </div>
  );
}

function Backups() {
  const { data: status, error: loadError, reload } = useLoad(getBackupStatus, []);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [restoring, setRestoring] = useState<BackupFile | null>(null);

  const run = async (action: () => Promise<string>) => {
    setMessage('');
    setError('');
    setIsBusy(true);
    try {
      setMessage(await action());
    } catch (err) {
      setError(messageOf(err));
    }
    await reload();
    setIsBusy(false);
  };

  if (!status) return <Panel title="Backups"><ErrorText>{loadError}</ErrorText></Panel>;

  const chooseFolder = (folder: string) => run(async () => {
    await setBackupFolder(folder);
    // Back up right away, so choosing a folder is all it takes to be safe.
    const file = await backUpNow();
    return `Backups are on. Saved ${file.name}.`;
  });

  return (
    <Panel title="Backups" subtitle="Saves a copy of everything in the app once a week when you open it, and keeps the 10 newest.">
      <div className="space-y-4">
        <FolderChoice key={status.folder ?? 'none'} status={status} isBusy={isBusy} onChoose={chooseFolder} onError={setError} />

        {status.folder && (
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" className="font-semibold" disabled={isBusy}
              onClick={() => run(async () => `Saved ${(await backUpNow()).name}.`)}>
              Back up now
            </Button>
            <p className="text-sm text-muted-foreground">
              {status.lastBackup ? `Last backup: ${formatTime(status.lastBackup)}` : 'No backups yet'}
            </p>
          </div>
        )}

        {message && <p role="status" className="text-sm text-good">{message}</p>}
        <ErrorText>{error || status.lastError}</ErrorText>
        {status.folder && !status.folderFound && !error && (
          <ErrorText>That folder isn't available right now. If it's on a USB drive, plug it in.</ErrorText>
        )}

        <p className="text-sm text-muted-foreground">
          Backups aren't encrypted and include every account on this computer, so save them somewhere private.
          For real safety, use a folder that syncs online or a USB drive. A copy on this same drive won't help if the drive fails.
        </p>

        {status.folder && status.folderFound && (status.backups.length === 0 ? <Empty>No backups in this folder yet.</Empty> : (
          <Table minWidth="min-w-[520px]" columns={[{ label: 'Backup' }, { label: 'Saved' }, { label: 'Size' }, { label: '' }]}>
            {status.backups.map((file) => (
              <tr key={file.name}>
                <th scope="row" className="font-medium!">{file.name}</th>
                <td>{formatTime(file.savedAt)}</td>
                <td>{formatSize(file.sizeInBytes)}</td>
                <td className="text-right">
                  <Button variant="outline" disabled={isBusy} onClick={() => setRestoring(file)}>Restore</Button>
                </td>
              </tr>
            ))}
          </Table>
        ))}
      </div>

      {restoring && <RestoreDialog file={restoring} onClose={() => setRestoring(null)} />}
    </Panel>
  );
}

function FolderChoice({ status, isBusy, onChoose, onError }: {
  status: BackupStatus; isBusy: boolean; onChoose: (folder: string) => void; onError: (message: string) => void;
}) {
  const [folder, setFolder] = useState(status.folder ?? status.suggestedFolder);

  const browse = async () => {
    try {
      const { folder: picked } = await browseForFolder();
      if (picked) setFolder(picked);
    } catch (err) {
      onError(messageOf(err));
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onChoose(folder);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-64 flex-1">
        <TextFieldLong label="Backup folder" value={folder} onChange={setFolder} />
      </div>
      {status.canBrowse && <Button type="button" variant="outline" size="lg" onClick={browse}>Browse</Button>}
      {folder !== status.folder && (
        <Button type="submit" size="lg" className="font-semibold" disabled={isBusy}>
          {status.folder ? 'Use this folder' : 'Turn on backups'}
        </Button>
      )}
    </form>
  );
}

// Folder paths can be longer than the 100 letters other fields allow.
const TextFieldLong = (props: { label: string; value: string; onChange: (value: string) => void }) => (
  <TextField {...props} required maxLength={400} />
);

function RestoreDialog({ file, onClose }: { file: BackupFile; onClose: () => void }) {
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const navigate = useNavigate();

  const handleRestore = async () => {
    setError('');
    setIsBusy(true);
    try {
      await restoreBackup(file.name);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(messageOf(err));
      setIsBusy(false);
    }
  };

  return (
    <AlertDialog open onOpenChange={(open) => !open && !isBusy && onClose()}>
      <AlertDialogContent className="bg-card">
        <AlertDialogHeader>
          <AlertDialogTitle>Go back to {formatTime(file.savedAt)}?</AlertDialogTitle>
          <AlertDialogDescription>
            Every account in the app goes back to how it was then, including passwords. What you have now is saved
            first, so you can undo this. You'll need to sign in again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorText>{error}</ErrorText>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>Cancel</AlertDialogCancel>
          <Button onClick={handleRestore} disabled={isBusy}>{isBusy ? 'Restoring...' : 'Restore'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsDone(false);
    if (password !== confirm) {
      setError('The new passwords do not match.');
      return;
    }
    try {
      await changePassword(current, password);
      setCurrent('');
      setPassword('');
      setConfirm('');
      setIsDone(true);
    } catch (err) {
      setError(messageOf(err));
    }
  };

  return (
    <Panel title="Change password">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField type="password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" required />
        <TextField type="password" label="New password" value={password} onChange={setPassword} autoComplete="new-password"
          minLength={8} required hint="At least 8 characters." />
        <TextField type="password" label="Type the new password again" value={confirm} onChange={setConfirm} autoComplete="new-password" required />
        <ErrorText>{error}</ErrorText>
        {isDone && <p role="status" className="text-sm text-good">Your password is changed.</p>}
        <Button type="submit" size="lg" className="font-semibold">Change password</Button>
      </form>
    </Panel>
  );
}

function Recovery() {
  const { data: user, reload } = useLoad(getCurrentUser, []);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      setCode((await createRecoveryCode(password)).recoveryCode);
      setPassword('');
      await reload();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  return (
    <Panel title="Recovery code"
      subtitle={user?.hasRecoveryCode ? 'You have one. Making a new code cancels the old one.' : "You don't have one yet."}>
      {code ? <RecoveryCodeBox code={code} /> : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">A recovery code lets you set a new password if you forget yours.</p>
          <TextField type="password" label="Your password" value={password} onChange={setPassword} autoComplete="current-password" required />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" size="lg" className="font-semibold">{user?.hasRecoveryCode ? 'Make a new code' : 'Make a recovery code'}</Button>
        </form>
      )}
    </Panel>
  );
}
