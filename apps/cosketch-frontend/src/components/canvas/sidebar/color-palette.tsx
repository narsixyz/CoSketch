'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { inkOn, paperOn, useBoardThemeStore } from '@/stores/board_theme.store';

const strokeColors = [
  { hex: 'transparent' },
  { hex: '#000000' },
  { hex: '#2456e6' },
  { hex: '#e2511f' },
  { hex: '#14895c' },
  { hex: '#c0c0c0' },
  { hex: '#d9d9d9' },
  { hex: '#a38d84' },
  { hex: '#5e9ea0' },
  { hex: '#72a4d4' },
  { hex: '#c59be7' },
  { hex: '#f191c1' },
  { hex: '#e28e7a' },
  { hex: '#468a55' },
  { hex: '#6dbb7a' },
  { hex: '#b66a2c' },
  { hex: '#f2a444' },
  { hex: '#f4768a' },
  { hex: '#ff1744' },
  { hex: '#ffc107' },
  { hex: '#00e676' },
  { hex: '#651fff' },
  { hex: '#29b6f6' },
];

const backgroundColors = [
  { hex: 'transparent' },
  { hex: '#ffffff' },
  { hex: '#e9ebee' },
  { hex: '#2456e6' },
  { hex: '#e2511f' },
  { hex: '#14895c' },
  { hex: '#f8f9fa' },
  { hex: '#f5f5f5' },
  { hex: '#e0f7fa' },
  { hex: '#b2ebf2' },
  { hex: '#b3e5fc' },
  { hex: '#a5d6a7' },
  { hex: '#dcedc8' },
  { hex: '#ffe082' },
  { hex: '#ffecb3' },
  { hex: '#ffe0b2' },
  { hex: '#ffab91' },
  { hex: '#f48fb1' },
  { hex: '#ce93d8' },
  { hex: '#263238' },
  { hex: '#37474f' },
  { hex: '#4a148c' },
  { hex: '#00695c' },
  { hex: '#5d4037' },
];

interface ColorPaletteProps {
  title: string;
  type: 'Stroke' | 'Background';
  selectedColor: string;
  setColor: (color: string) => void;
}

/** The colours used most, with the rest a press away. */
const ColorPalette = ({ title, type, selectedColor, setColor }: ColorPaletteProps) => {
  const theme = useBoardThemeStore(s => s.theme);
  const [isOpen, setIsOpen] = useState(false);
  const all = type === 'Stroke' ? strokeColors : backgroundColors;
  const quick = type === 'Stroke' ? all.slice(1, 6) : all.slice(0, 5);
  // A colour picked from the full set stays in view when it is folded away.
  const folded = quick.some(({ hex }) => hex === selectedColor) ? quick : [...quick.slice(0, 4), { hex: selectedColor }];
  // Black ink turns white on a dark board, so its swatch does too.
  const shown = (hex: string) => (type === 'Stroke' ? inkOn(theme, hex) : paperOn(theme, hex));

  return (
    <div role='group' aria-label={title}>
      <p className='canvas-label'>{title}</p>
      <div className='grid grid-cols-6 gap-1.5'>
        {(isOpen ? all : folded).map(({ hex }) => (
          <button
            key={hex}
            className={clsx('canvas-swatch', hex === 'transparent' && 'canvas-swatch-none')}
            style={hex === 'transparent' ? undefined : { backgroundColor: shown(hex) }}
            title={hex === 'transparent' ? 'None' : hex}
            aria-label={hex === 'transparent' ? 'None' : hex}
            aria-pressed={selectedColor === hex}
            onClick={() => setColor(hex)}
          />
        ))}
        <button className='canvas-btn canvas-more' aria-label={isOpen ? 'Fewer colours' : 'More colours'} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          <ChevronDown size={16} className={isOpen ? 'rotate-180' : undefined} />
        </button>
      </div>
    </div>
  );
};

export default ColorPalette;
