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

interface EntryActionsProps {
  name: string;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  // The pages place these buttons on both colored cards and plain white rows.
  onColor?: boolean;
}

// Shared by all three pages so that deleting always asks first and always behaves the same.
export function EntryActions({ name, onEdit, onDelete, onColor = false }: EntryActionsProps) {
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

  const buttonStyle = onColor
      ? 'bg-white/20 hover:bg-white/40 text-white focus-visible:ring-white'
      : 'bg-gray-100 hover:bg-gray-200 text-gray-700 focus-visible:ring-gray-400';
  const buttonClass = `p-2 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 ${buttonStyle}`;

  return (
      <div className="flex items-center space-x-2 shrink-0">
        <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} title="Edit" className={buttonClass}>
          <Pencil className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setIsConfirming(true)} aria-label={`Delete ${name}`} title="Delete" className={buttonClass}>
          <Trash2 className="w-4 h-4" />
        </button>

        <AlertDialog open={isConfirming} onOpenChange={handleOpenChange}>
          <AlertDialogContent className="bg-white">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{name}"?</AlertDialogTitle>
              <AlertDialogDescription>
                It will be removed from your totals. This can't be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              {/* A plain Button because AlertDialogAction closes the dialog before the delete has finished. */}
              <Button onClick={handleDelete} disabled={isDeleting} className="bg-red-600 hover:bg-red-700 text-white">
                {isDeleting ? 'Deleting...' : 'Delete'}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
  );
}
