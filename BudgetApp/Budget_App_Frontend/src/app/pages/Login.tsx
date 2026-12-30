import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { TextField } from '../components/Form';
import { ErrorText } from '../components/Page';
import { RecoveryCodeBox } from '../components/RecoveryCodeBox';
import { login, register, resetPassword } from '../../services/loginService';

type Mode = 'sign-in' | 'new-user' | 'forgot';

const text: Record<Mode, { title: string; button: string }> = {
  'sign-in': { title: 'Sign in to your budget', button: 'Sign In' },
  'new-user': { title: 'Create an account', button: 'Create Account' },
  forgot: { title: 'Set a new password', button: 'Set Password' },
};

export function Login() {
  const [mode, setMode] = useState<Mode>('sign-in');
  const [username, setUsername] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Set after creating an account or resetting a password. Has to be saved before going on.
  const [newCode, setNewCode] = useState('');
  const navigate = useNavigate();

  const isNewPassword = mode !== 'sign-in';

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setRecoveryCode('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (isNewPassword && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'sign-in') {
        await login({ username, password });
        navigate('/');
      } else {
        const result = mode === 'new-user'
          ? await register({ username, password })
          : await resetPassword(username, recoveryCode, password);
        setNewCode(result.recoveryCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <main className="w-full max-w-md rounded-xl border bg-card p-8">
        <div className="mb-6 text-center">
          <div aria-hidden className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-3xl font-bold text-primary-foreground">$</div>
          <h1 className="text-3xl font-bold">Budget Tracker</h1>
          <p className="text-muted-foreground">{newCode ? 'Save your recovery code' : text[mode].title}</p>
        </div>

        {newCode ? (
          <div className="space-y-4">
            <RecoveryCodeBox code={newCode} />
            <Button size="lg" className="w-full font-semibold" onClick={() => navigate('/')}>I saved it, continue</Button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField label="Username" value={username} onChange={setUsername} autoComplete="username" required
                minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" title="Letters, numbers, and underscores only" />
              {mode === 'forgot' && (
                <TextField label="Recovery code" value={recoveryCode} onChange={setRecoveryCode} autoComplete="off" required
                  placeholder="XXXX-XXXX-XXXX-XXXX" hint="The code you saved when you made your account, or later in Settings." />
              )}
              <TextField type="password" label={mode === 'forgot' ? 'New password' : 'Password'} value={password} onChange={setPassword}
                autoComplete={isNewPassword ? 'new-password' : 'current-password'} required
                minLength={isNewPassword ? 8 : undefined} hint={isNewPassword ? 'At least 8 characters.' : undefined} />
              {isNewPassword && (
                <TextField type="password" label="Type the password again" value={confirmPassword} onChange={setConfirmPassword}
                  autoComplete="new-password" required />
              )}
              <ErrorText>{error}</ErrorText>
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full font-semibold">
                {isSubmitting ? 'Please wait...' : text[mode].button}
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t pt-6 text-sm">
              {mode !== 'sign-in' && <LinkButton onClick={() => switchMode('sign-in')}>Back to sign in</LinkButton>}
              {mode === 'sign-in' && <LinkButton onClick={() => switchMode('new-user')}>Create an account</LinkButton>}
              {mode === 'sign-in' && <LinkButton onClick={() => switchMode('forgot')}>Forgot password?</LinkButton>}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

const LinkButton = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" onClick={onClick} className="text-sm font-medium text-primary underline-offset-4 hover:underline">{children}</button>
);
