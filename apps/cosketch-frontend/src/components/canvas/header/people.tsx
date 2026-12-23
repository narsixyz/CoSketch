'use client';

import { useCallback, useRef, useState } from 'react';
import type { Person } from '@repo/types';
import useDismiss from '@/hooks/useDismiss';
import { colorOf, usePresenceStore } from '@/stores/presence.store';

const SHOWN = 3;

const Face = ({ person }: { person: Person }) => (
  <span className='canvas-face' style={{ background: colorOf(person) }} aria-hidden='true'>
    {Array.from(person.name)[0]?.toUpperCase()}
  </span>
);

/** Who else has the board open right now. Hidden while you are on it alone. */
const People = () => {
  const people = usePresenceStore(s => s.people);
  const self = usePresenceStore(s => s.self);
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, isOpen, useCallback(() => setIsOpen(false), []));

  const you = people.find(({ id }) => id === self);
  // Someone with two tabs open is still one person.
  const others = [...new Map(people.map(person => [person.userId, person])).values()].filter(
    ({ userId }) => userId !== you?.userId,
  );
  if (!you || !others.length) return null;

  const faces = others.length > SHOWN ? others.slice(0, SHOWN - 1) : others;
  const count = others.length + 1;

  return (
    <div className='canvas-people' ref={ref}>
      <button
        aria-expanded={isOpen}
        aria-label={`${count} people on this board`}
        onClick={() => setIsOpen(open => !open)}
      >
        {faces.map(person => (
          <Face key={person.userId} person={person} />
        ))}
        {others.length > faces.length && <span className='canvas-face'>+{others.length - faces.length}</span>}
      </button>

      {isOpen && (
        <div className='canvas-panel'>
          <p>{count} people on this board</p>
          <ul>
            {[you, ...others].map(person => (
              <li key={person.userId}>
                <Face person={person} />
                <span>{person.name}</span>
                {person === you && <small>You</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default People;
