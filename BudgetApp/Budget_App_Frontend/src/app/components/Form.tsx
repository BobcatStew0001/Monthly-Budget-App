import { FormEvent, ReactNode, useId, useState } from 'react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { ErrorText } from './Page';

const box = `w-full rounded-lg border border-input bg-input-background px-3 py-2 text-foreground
  placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`;

// The pop-up every add and edit form uses.
export function FormModal({ title, description, submitLabel = 'Save', onSubmit, onClose, children }: {
  title: string;
  description?: string;
  submitLabel?: string;
  // Throw an Error to keep the form open and show its message.
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}) {
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSubmit();
      onClose();
    } catch (err) {
      // Leave the form open so nothing typed is lost.
      setError(err instanceof Error ? err.message : 'Could not save.');
      setIsSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-card p-8 sm:max-w-md">
        <DialogTitle className="text-2xl font-bold">{title}</DialogTitle>
        <DialogDescription className={description ? '' : 'sr-only'}>
          {description ?? `${title} form`}
        </DialogDescription>
        <form onSubmit={handleSubmit} className="space-y-4">
          {children}
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="lg" className="flex-1 font-semibold" disabled={isSaving}>
              {isSaving ? 'Saving...' : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface TextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  required?: boolean;
}

export function TextField({ label, value, onChange, hint, type = 'text', ...rest }: TextProps & {
  type?: 'text' | 'password'; autoComplete?: string; minLength?: number; maxLength?: number; pattern?: string; title?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id) => <input id={id} type={type} className={box} value={value} maxLength={100}
        onChange={(event) => onChange(event.target.value)} {...rest} />}
    </Field>
  );
}

// Keeps the amount as text while typing, so "12." doesn't turn into "12" halfway through.
export function MoneyField({ label, value, onChange, hint, placeholder = '0.00', required = true }: TextProps) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <div className="relative">
          <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
          <input id={id} type="number" inputMode="decimal" min="0" step="0.01" className={`${box} pl-7`}
            value={value} placeholder={placeholder} required={required}
            onChange={(event) => onChange(event.target.value)} />
        </div>
      )}
    </Field>
  );
}

export function DateField({ label, value, onChange, hint, required = true }: TextProps) {
  return (
    <Field label={label} hint={hint}>
      {(id) => <input id={id} type="date" className={box} value={value} required={required}
        min="2000-01-01" max="2100-12-31" onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}

export interface Option {
  value: string;
  label: string;
}

export function SelectField({ label, value, onChange, options, hint }: TextProps & { options: Option[] }) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <select id={id} className={box} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export const FormNote = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">{children}</p>
);
