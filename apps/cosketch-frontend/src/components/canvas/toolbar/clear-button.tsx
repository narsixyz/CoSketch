'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import clsx from 'clsx';
import ConfirmationDialog from '@/components/dialogbox/confirmation-dialog';
import type { CanvasMessage } from '@/hooks/useSocket';
import { useCanvasEngineStore } from '@/stores/canvas.store';
import Tooltip from './tooltip';

interface ClearButtonProps {
  roomId: string;
  sendMessage: (message: CanvasMessage) => void;
  className?: string;
}

const ClearButton = ({ roomId, sendMessage, className }: ClearButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { canvasEngine } = useCanvasEngineStore();

  const clear = () => {
    sendMessage({ type: 'canvas:clear', room: roomId });
    canvasEngine?.cleanCanvas();
    setIsOpen(false);
  };

  return (
    <div className='group relative'>
      <button className={clsx('canvas-btn canvas-tool canvas-danger', className)} aria-label='Clear the board' onClick={() => setIsOpen(true)}>
        <Trash2 size={17} />
      </button>
      <Tooltip tooltip='Clear the board' />
      <ConfirmationDialog
        isOpen={isOpen}
        danger
        title='Clear the board?'
        message='Every drawing on it goes, for everyone here. This cannot be undone.'
        confirmText='Clear board'
        onConfirm={clear}
        onCancel={() => setIsOpen(false)}
      />
    </div>
  );
};

export default ClearButton;
