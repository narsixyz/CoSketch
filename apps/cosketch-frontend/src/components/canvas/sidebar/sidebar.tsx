'use client';

import { Tool } from '@/type/tool';
import clsx from 'clsx';
import { useCallback, useRef, useState } from 'react';
import type { CanvasMessage } from '@/hooks/useSocket';
import useDismiss from '@/hooks/useDismiss';
import ClearButton from '../toolbar/clear-button';
import People from '../header/people';
import LockButton from '../toolbar/lock-button';
import { SlidersHorizontal } from 'lucide-react';
import {
  HachureSquareIcon,
  SquareIcon,
  CrossHatchSquareIcon,
} from '@/data/icons/canvas-sidebar/fill-icons';
import {
  HorizontalLineIcon,
  BoldHorizontalLineIcon,
  ThickHorizontalLineIcon,
  ThinHorizontalLineIcon,
  DashedLineIcon,
  DottedLineIcon,
  SquiggleLineIcon,
  ComplexSquiggleIcon,
  SketchyLineIcon,
} from '@/data/icons/canvas-sidebar/stroke-icons';

import ColorPalette from './color-palette';
import IconSelector from './icon-selector';
import { useCanvasStyleStore } from '@/stores/canvas_style.store';
import { useIsShapeSelectedStore } from '@/stores/shape_selected.store';

interface SidebarProps {
  roomId: string;
  sendMessage: (message: CanvasMessage) => void;
  selectedTool: Tool;
}

/**
 * How the next thing drawn will look. On a phone the panel would cover the
 * board, so it opens from a button, beside the two that have no room below.
 */
const Sidebar = ({ roomId, sendMessage, selectedTool }: SidebarProps) => {
  const style = useCanvasStyleStore();
  const { isShapeSelected } = useIsShapeSelectedStore();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, isOpen, useCallback(() => setIsOpen(false), []));

  const isHidden = !isShapeSelected && (selectedTool === 'Eraser' || selectedTool === 'Selection');

  return (
    <div ref={ref}>
      <div className='canvas-row lg:hidden'>
        <button className={clsx('canvas-panel canvas-btn canvas-single gap-2 px-3.5', isHidden && 'invisible')} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          <SlidersHorizontal size={17} />
          Style
        </button>
        <div className='relative flex gap-2'>
          <People />
          <div className='canvas-panel flex p-1'>
            <LockButton />
            <ClearButton roomId={roomId} sendMessage={sendMessage} />
          </div>
        </div>
      </div>
      <section className={clsx('canvas-panel canvas-style scrollbar-hide', isHidden ? 'hidden' : isOpen ? 'grid' : 'hidden lg:grid')} aria-label='Style'>
        <ColorPalette title='Line colour' type='Stroke' selectedColor={style.strokeColor} setColor={style.setStrokeColor} />
        <ColorPalette title='Fill colour' type='Background' selectedColor={style.backgroundColor} setColor={style.setBackgroundColor} />
        <IconSelector
          title='Fill'
          icons={[
            { Icon: HachureSquareIcon, key: 'hachure', label: 'Lines' },
            { Icon: CrossHatchSquareIcon, key: 'cross-hatch', label: 'Crossed' },
            { Icon: SquareIcon, key: 'solid', label: 'Solid' },
          ]}
          selectedIcon={style.fillStyle}
          setSelectedIcon={style.setFillStyle}
        />
        <IconSelector
          title='Line width'
          icons={[
            { Icon: HorizontalLineIcon, key: 'thin', label: 'Thin' },
            { Icon: BoldHorizontalLineIcon, key: 'medium', label: 'Medium' },
            { Icon: ThickHorizontalLineIcon, key: 'thick', label: 'Thick' },
          ]}
          selectedIcon={style.strokeWidth}
          setSelectedIcon={style.setStrokeWidth}
        />
        <IconSelector
          title='Line style'
          icons={[
            { Icon: ThinHorizontalLineIcon, key: 'solid', label: 'Solid' },
            { Icon: DashedLineIcon, key: 'dashed', label: 'Dashed' },
            { Icon: DottedLineIcon, key: 'dotted', label: 'Dotted' },
          ]}
          selectedIcon={style.strokeStyle}
          setSelectedIcon={style.setStrokeStyle}
        />
        <IconSelector
          title='Sloppiness'
          icons={[
            { Icon: SquiggleLineIcon, key: 'none', label: 'Straight' },
            { Icon: ComplexSquiggleIcon, key: 'normal', label: 'Loose' },
            { Icon: SketchyLineIcon, key: 'high', label: 'Messy' },
          ]}
          selectedIcon={style.roughness}
          setSelectedIcon={style.setRoughness}
        />
      </section>
    </div>
  );
};

export default Sidebar;
