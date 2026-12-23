import type { ComponentType } from 'react';
import clsx from 'clsx';

interface IconSelectorProps<T extends string> {
  icons: { Icon: ComponentType; key: T; label: string }[];
  selectedIcon: T;
  setSelectedIcon: (key: T) => void;
  title: string;
}

const IconSelector = <T extends string>({ icons, selectedIcon, setSelectedIcon, title }: IconSelectorProps<T>) => (
  <div role='group' aria-label={title}>
    <p className='canvas-label'>{title}</p>
    <div className='grid grid-cols-3 gap-1'>
      {icons.map(({ Icon, key, label }) => (
        <button key={key} className={clsx('canvas-btn canvas-choice', selectedIcon === key && 'canvas-btn-selected')} aria-label={`${title} - ${key}`} title={label} aria-pressed={selectedIcon === key} onClick={() => setSelectedIcon(key)}>
          <Icon />
        </button>
      ))}
    </div>
  </div>
);

export default IconSelector;
