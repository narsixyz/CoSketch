import { create } from 'zustand';
import type { Person } from '@repo/types';

/** Each works under white text, and on both the white and the dark board. */
const COLORS = ['#d6336c', '#1971c2', '#24783a', '#c2410c', '#7048e8', '#0b7285', '#a626a4', '#5f6b00', '#364fc7', '#96510a'];

export const colorOf = (person: Person) => COLORS[person.color % COLORS.length];

interface PresenceStore {
  /** This tab's own id, once the server has let it in. */
  self: string | null;
  people: Person[];
  sync: (self: string, people: Person[]) => void;
  join: (person: Person) => void;
  leave: (id: string) => void;
  clear: () => void;
}

/** Everyone who has this board open right now, this tab included. */
export const usePresenceStore = create<PresenceStore>()(set => ({
  self: null,
  people: [],
  sync: (self, people) => set({ self, people }),
  join: person =>
    set(({ people }) => ({ people: [...people.filter(({ id }) => id !== person.id), person] })),
  leave: id => set(({ people }) => ({ people: people.filter(person => person.id !== id) })),
  clear: () => set({ self: null, people: [] }),
}));
