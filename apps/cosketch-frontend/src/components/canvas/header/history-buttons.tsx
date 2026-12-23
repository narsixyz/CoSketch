'use client';

import { Redo2, Undo2 } from 'lucide-react';
import { useCanvasEngineStore } from '@/stores/canvas.store';
import Tooltip from '../toolbar/tooltip';

const HistoryButtons = () => {
  const { canvasEngine } = useCanvasEngineStore();
  const buttons = [
    ['Undo', Undo2, () => canvasEngine?.undo()],
    ['Redo', Redo2, () => canvasEngine?.redo()],
  ] as const;

  return (
    <div className='canvas-panel flex p-1'>
      {buttons.map(([label, Icon, run]) => (
        <div key={label} className='group relative'>
          <button className='canvas-btn canvas-tool' aria-label={label} onClick={run}>
            <Icon size={18} />
          </button>
          <Tooltip tooltip={label} />
        </div>
      ))}
    </div>
  );
};

export default HistoryButtons;
