import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import { Button } from './ui/button';
import { ErrorText } from './Page';

interface EntryActionsProps {
  name: string;
  onEdit?: () => void;
  onDelete: () => Promise<void>;
  // What the confirmation says will happen.
  deleteMessage?: string;
}

// Shared by all pages so that deleting always asks first and always behaves the same.
export function EntryActions({ name, onEdit, onDelete, deleteMessage }: EntryActionsProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleOpenChange = (open: boolean) => {
    setIsConfirming(open);
    setError('');
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setError('');
    try {
      await onDelete();
      setIsConfirming(false);
    } catch (err) {
      // Stay open on failure: closing would look like the entry had been deleted.
      setError(err instanceof Error ? err.message : 'Could not delete this entry.');
    } finally {
      setIsDeleting(false);
    }
  };

  const buttonClass = `rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground
    focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`;

  return (
    <div className="flex shrink-0 items-center justify-end gap-1">
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} title="Edit" className={buttonClass}>
          <Pencil className="h-4 w-4" />
        </button>
      )}
      <button type="button" onClick={() => setIsConfirming(true)} aria-label={`Remove ${name}`} title="Remove" className={buttonClass}>
        <Trash2 className="h-4 w-4" />
      </button>

      <AlertDialog open={isConfirming} onOpenChange={handleOpenChange}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove "{name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteMessage ?? "It will be removed from your totals. This can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorText>{error}</ErrorText>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            {/* A plain Button because AlertDialogAction closes the dialog before the delete has finished. */}
            <Button onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-white hover:bg-destructive/90">
              {isDeleting ? 'Removing...' : 'Remove'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
