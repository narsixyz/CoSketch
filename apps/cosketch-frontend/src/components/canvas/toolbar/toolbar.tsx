'use client';

import { useEffect } from 'react';
import type { CanvasMessage } from '@/hooks/useSocket';
import { useToolStore } from '@/stores/tool.store';
import ClearButton from './clear-button';
import LockButton from './lock-button';
import ToolbarButton from './toolbar-button';
import { tools } from './tools';

interface ToolbarProps {
  roomId: string;
  sendMessage: (message: CanvasMessage) => void;
}

const Toolbar = ({ sendMessage, roomId }: ToolbarProps) => {
  const { selectedTool, setSelectedTool } = useToolStore();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Numbers typed into a text are part of the text.
      if (event.target instanceof HTMLInputElement) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      const picked = tools.find(tool => tool.id === event.key.toUpperCase());
      if (picked && picked.tool !== selectedTool) setSelectedTool(picked.tool);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTool, setSelectedTool]);

  return (
    <nav className='canvas-panel flex items-center gap-1 p-1' aria-label='Tools'>
      <LockButton />
      <div className='canvas-divider' />
      {tools.map(tool => (
        <ToolbarButton key={tool.id} id={tool.id} icon={tool.icon} label={tool.label} isSelected={selectedTool === tool.tool} onClick={() => setSelectedTool(tool.tool)} />
      ))}
      <div className='canvas-divider' />
      <ClearButton roomId={roomId} sendMessage={sendMessage} />
    </nav>
  );
};

export default Toolbar;
