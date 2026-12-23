import { create } from 'zustand';
import { Tool } from '@/type/tool';

type ToolState = {
  selectedTool: Tool;
  setSelectedTool: (tool: Tool) => void;
  /** Locked: the tool stays picked after each shape. */
  isLocked: boolean;
  toggleLock: () => void;
  /** Called by the engine once a shape is finished. */
  finishShape: () => void;
};

export const useToolStore = create<ToolState>((set, get) => ({
  selectedTool: 'Selection',
  setSelectedTool: tool => set({ selectedTool: tool }),
  isLocked: false,
  toggleLock: () => set({ isLocked: !get().isLocked }),
  finishShape: () => {
    if (!get().isLocked) set({ selectedTool: 'Selection' });
  },
}));
