'use client';

import clsx from 'clsx';
import { useToolStore } from '@/stores/tool.store';
import { tools } from './tools';

/** The tools along the bottom of a phone, all in reach at once. */
const MobileToolbar = () => {
  const { selectedTool, setSelectedTool } = useToolStore();

  return (
    <nav className='canvas-panel mobile-toolbar-panel scrollbar-hide lg:hidden' aria-label='Tools'>
      {tools.map(({ icon: Icon, tool, label }) => (
        <button key={tool} className={clsx('canvas-btn', selectedTool === tool && 'canvas-btn-selected')} aria-label={label} aria-pressed={selectedTool === tool} onClick={() => setSelectedTool(tool)}>
          <Icon size={20} />
        </button>
      ))}
    </nav>
  );
};

export default MobileToolbar;
