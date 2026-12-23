'use client';

import { Moon, Sun } from 'lucide-react';
import { useBoardThemeStore } from '@/stores/board_theme.store';
import Tooltip from '../toolbar/tooltip';

const ThemeButton = () => {
  const { theme, toggleTheme } = useBoardThemeStore();
  const label = theme === 'light' ? 'Dark board' : 'White board';

  return (
    <div className='group relative'>
      <button className='canvas-panel canvas-btn canvas-single' aria-label={label} onClick={toggleTheme}>
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </button>
      <Tooltip tooltip={label} />
    </div>
  );
};

export default ThemeButton;
