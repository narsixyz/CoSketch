import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { CanvasEngine } from '@/canvas_engine/CanvasEngine';
import { colorOf, usePresenceStore } from '@/stores/presence.store';

/** Where a cursor was last said to be, and where it is drawn on the way there. */
export interface Cursor {
  x: number;
  y: number;
  shownX: number;
  shownY: number;
}

/** Cursors move many times a second, so they live outside React's state. */
export type Cursors = Map<string, Cursor>;

/** How fast a cursor closes in on its place, in milliseconds. */
const EASE = 45;

const LiveCursors = ({ engine, cursors }: { engine: CanvasEngine; cursors: RefObject<Cursors> }) => {
  const people = usePresenceStore(s => s.people);
  const self = usePresenceStore(s => s.self);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let before = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const step = still.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) / EASE);
      before = now;
      for (const node of layer.current?.children ?? []) {
        const element = node as HTMLElement;
        const cursor = cursors.current.get(element.dataset.id!);
        const visibility = cursor ? 'visible' : 'hidden';
        if (element.style.visibility !== visibility) element.style.visibility = visibility;
        if (!cursor) continue;
        cursor.shownX += (cursor.x - cursor.shownX) * step;
        cursor.shownY += (cursor.y - cursor.shownY) * step;
        // Placed on the board every frame, so it stays put while you pan or zoom.
        const { x, y } = engine.worldToScreen(cursor.shownX, cursor.shownY);
        const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        if (element.style.transform !== transform) element.style.transform = transform;
      }
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [engine, cursors]);

  return (
    <div className='canvas-cursors' ref={layer} aria-hidden='true'>
      {people
        .filter(({ id }) => id !== self)
        .map(person => (
          <div key={person.id} data-id={person.id} style={{ '--who': colorOf(person), visibility: 'hidden' } as CSSProperties}>
            <svg width='22' height='24' viewBox='0 0 22 24'>
              <path d='M2 2.2 6.3 20.4 10.7 13.2 19 11.6Z' />
            </svg>
            <span>{person.name}</span>
          </div>
        ))}
    </div>
  );
};

export default LiveCursors;
