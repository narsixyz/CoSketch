import { create } from 'zustand';

export type Grid = 'none' | 'iso';

const KEY = 'cosketch-grid';

interface GridStore {
  grid: Grid;
  toggleGrid: () => void;
}

/** A plain board, or an isometric grid that shapes snap to. */
export const useGridStore = create<GridStore>()((set, get) => ({
  grid:
    typeof window !== 'undefined' && localStorage.getItem(KEY) === 'iso'
      ? 'iso'
      : 'none',
  toggleGrid: () => {
    const grid = get().grid === 'iso' ? 'none' : 'iso';
    localStorage.setItem(KEY, grid);
    set({ grid });
  },
}));
