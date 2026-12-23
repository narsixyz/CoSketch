'use client';

import { Box } from 'lucide-react';
import clsx from 'clsx';
import { useGridStore } from '@/stores/grid.store';
import Tooltip from '../toolbar/tooltip';

const GridButton = () => {
  const { grid, toggleGrid } = useGridStore();

  return (
    <div className='group relative'>
      <button className={clsx('canvas-panel canvas-btn canvas-single', grid === 'iso' && 'canvas-btn-selected')} aria-label='Isometric grid' aria-pressed={grid === 'iso'} onClick={toggleGrid}>
        <Box size={18} />
      </button>
      <Tooltip tooltip='Isometric grid' />
    </div>
  );
};

export default GridButton;
