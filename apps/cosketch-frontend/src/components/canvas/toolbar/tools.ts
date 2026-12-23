import { Circle, Diamond, Eraser, Minus, MousePointer2, MoveRight, Pencil, Pentagon, Square, Type, type LucideIcon } from 'lucide-react';
import type { Tool } from '@/type/tool';

/** Every tool, in order, with the key that picks it. */
export const tools: { icon: LucideIcon; tool: Tool; id: string; label: string }[] = [
  { icon: MousePointer2, tool: 'Selection', id: '1', label: 'Select' },
  { icon: Square, tool: 'Rectangle', id: '2', label: 'Rectangle' },
  { icon: Diamond, tool: 'Diamond', id: '3', label: 'Diamond' },
  { icon: Circle, tool: 'Ellipse', id: '4', label: 'Ellipse' },
  { icon: MoveRight, tool: 'Arrow', id: '5', label: 'Arrow' },
  { icon: Minus, tool: 'Line', id: '6', label: 'Line' },
  { icon: Pentagon, tool: 'Polygon', id: 'P', label: 'Polygon' },
  { icon: Pencil, tool: 'Freehand', id: '7', label: 'Draw' },
  { icon: Type, tool: 'Text', id: '8', label: 'Text' },
  { icon: Eraser, tool: 'Eraser', id: '9', label: 'Eraser' },
];
