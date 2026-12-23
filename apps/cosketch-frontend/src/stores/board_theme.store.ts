import { create } from 'zustand';

export type BoardTheme = 'light' | 'dark';

const KEY = 'cosketch-board';

interface BoardThemeStore {
  theme: BoardTheme;
  toggleTheme: () => void;
}

/** White board or dark board. It is each person's own choice, not the room's. */
export const useBoardThemeStore = create<BoardThemeStore>()((set, get) => ({
  theme:
    typeof window !== 'undefined' && localStorage.getItem(KEY) === 'dark'
      ? 'dark'
      : 'light',
  toggleTheme: () => {
    const theme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(KEY, theme);
    set({ theme });
  },
}));

/** A white fill is paper, so it takes the colour of the board. */
export const paperOn = (theme: BoardTheme, color: string) =>
  theme === 'dark' && color.toLowerCase() === '#ffffff' ? '#191a1f' : color;

/** Plain ink is black on a white board and white on a dark one. */
export const inkOn = (theme: BoardTheme, color: string) => {
  const plain = ['white', '#ffffff', '#000000', '#16181a'].includes(
    color.toLowerCase(),
  );
  if (!plain) return color;
  return theme === 'light' ? '#16181a' : '#ffffff';
};
