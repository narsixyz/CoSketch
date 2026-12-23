import type { ReactNode } from 'react';
import Dialog from '@/components/ui/dialog';

interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: ReactNode;
  confirmText: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmationDialog = ({ isOpen, title, message, confirmText, danger, onConfirm, onCancel }: ConfirmationDialogProps) =>
  isOpen ? (
    <Dialog title={title} text={message} onClose={onCancel}>
      <div className='ui-dialog-actions'>
        <button className='ui-button' data-quiet='' data-small='' onClick={onCancel}>
          Cancel
        </button>
        <button className='ui-button' data-small='' data-danger={danger ? '' : undefined} onClick={onConfirm}>
          {confirmText}
        </button>
      </div>
    </Dialog>
  ) : null;

export default ConfirmationDialog;
