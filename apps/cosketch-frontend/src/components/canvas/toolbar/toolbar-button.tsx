import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import Tooltip from './tooltip';

interface ToolbarButtonProps {
  id: string;
  label: string;
  isSelected: boolean;
  onClick: () => void;
  icon: LucideIcon;
}

const ToolbarButton = ({ icon: Icon, isSelected, onClick, id, label }: ToolbarButtonProps) => (
  <div className='group relative'>
    <button className={clsx('canvas-btn canvas-tool relative', isSelected && 'canvas-btn-selected')} aria-label={label} aria-pressed={isSelected} onClick={onClick}>
      <Icon size={17} />
      <span className='canvas-key'>{id}</span>
    </button>
    <Tooltip tooltip={`${label}, ${id}`} />
  </div>
);

export default ToolbarButton;
