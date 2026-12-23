'use client';

import { LockKeyhole, LockKeyholeOpen } from 'lucide-react';
import clsx from 'clsx';
import { useToolStore } from '@/stores/tool.store';
import Tooltip from './tooltip';

const LockButton = ({ className }: { className?: string }) => {
  const { isLocked, toggleLock } = useToolStore();

  return (
    <div className='group relative'>
      <button className={clsx('canvas-btn canvas-tool', className, isLocked && 'canvas-btn-selected')} aria-label='Keep the tool after drawing' aria-pressed={isLocked} onClick={toggleLock}>
        {isLocked ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />}
      </button>
      <Tooltip tooltip='Keep the tool after drawing' />
    </div>
  );
};

export default LockButton;
