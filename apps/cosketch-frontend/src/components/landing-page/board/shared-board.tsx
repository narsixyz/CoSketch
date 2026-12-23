'use client';

import { useEffect, useRef, useState } from 'react';
import { Circle, Diamond, MoveRight, Pencil, Square, Trash } from 'lucide-react';
import { pencil } from '@/data/fonts';
import { fit, ink, paint, type Inked, type Mark, type Point } from './ink';

const WORLD: [number, number] = [560, 440];
/** Their board has no toolbar, so its view starts lower down the same world. */
const TOP = 48;
const INK = '#17233f';
const THEM = '#e8502c';

/** What you draw with: a light fill for shapes, a strong line for the pen. */
const COLORS = [
  { name: 'Blue', fill: '#9cc4ff', line: '#2456e6' },
  { name: 'Yellow', fill: '#ffd55c', line: '#b97a00' },
  { name: 'Green', fill: '#a9dba0', line: '#2e8b4e' },
] as const;

/** The app's own tools, with the keys that pick them there. */
const TOOLS = [
  { id: 'rect', key: '2', label: 'Rectangle', Icon: Square },
  { id: 'diamond', key: '3', label: 'Diamond', Icon: Diamond },
  { id: 'ellipse', key: '4', label: 'Ellipse', Icon: Circle },
  { id: 'arrow', key: '5', label: 'Arrow', Icon: MoveRight },
  { id: 'pen', key: '7', label: 'Draw', Icon: Pencil },
] as const;
type ToolId = (typeof TOOLS)[number]['id'];

type Placed = { inked: Inked; since: number; theirs: boolean };

/* The ground floor of the house above, 40 to the metre, with one room to fill. */
const M = 40;
const px = (x: number) => 40 + x * M;
const py = (y: number) => 78 + y * M;
const base = { color: INK, roughness: 1, width: 1 } as const;
const box = (x1: number, y1: number, x2: number, y2: number) => [px(x1), py(y1), (x2 - x1) * M, (y2 - y1) * M] as [number, number, number, number];
const item = (x1: number, y1: number, x2: number, y2: number, fill = '#ffffff'): Mark => ({ ...base, kind: 'rect', box: box(x1, y1, x2, y2), fill, fillStyle: 'solid' });
const wall = (x1: number, y1: number, x2: number, y2: number) => item(x1, y1, x2, y2, INK);
const floor = (x1: number, y1: number, x2: number, y2: number, fill: string): Mark => ({ kind: 'rect', box: box(x1, y1, x2, y2), color: 'transparent', roughness: 0, fill, fillStyle: 'solid' });
const round = (x: number, y: number, size: number, fill: string): Mark => ({ ...base, kind: 'ellipse', box: box(x, y, x + size, y + size), fill, fillStyle: 'solid' });
const rule = (x1: number, y1: number, x2: number, y2: number, color: string = INK): Mark => ({ ...base, color, kind: 'line', from: [px(x1), py(y1)], to: [px(x2), py(y2)] });
/** A door, standing open. */
const door = (x: number, y: number, size: number, angle: number) => rule(x, y, x + size * Math.cos(angle), y + size * Math.sin(angle));

const [WOOD, SEA, CORAL, SUN, LEAF] = ['#ffd9a0', '#9cc4ff', '#ff9f86', '#ffd55c', '#a9dba0'];

const STARTER: Mark[] = [
  // Boards underfoot, tiles in the washroom, nothing yet in the last room.
  floor(0.2, 0.2, 7.1, 7.8, '#fff4e0'), floor(7.1, 0.2, 11.8, 3.3, '#e3f1fb'),
  ...[1.2, 2.2, 3.2, 4.2, 5.2, 6.2, 7.2].map(y => rule(0.3, y, 6.95, y, '#f3dcb4')),
  wall(0, 0, 3, 0.26), wall(4.6, 0, 9, 0.26), wall(10.4, 0, 12, 0.26), wall(0, 0.26, 0.26, 3.4), wall(0, 7.74, 0.6, 8), wall(7, 7.74, 7.8, 8), wall(11, 7.74, 12, 8), wall(11.74, 0.26, 12, 7.74),
  wall(7, 0.26, 7.18, 2.3), wall(7, 3.2, 7.18, 5.1), wall(7, 6.1, 7.18, 7.74), wall(7.18, 3.2, 10.2, 3.38), wall(11.1, 3.2, 11.74, 3.38),
  // Windows.
  ...[0.06, 0.2].flatMap(y => [rule(3, y, 4.6, y), rule(9, y, 10.4, y)]),
  ...[7.8, 7.94].flatMap(y => [rule(0.6, y, 7, y), rule(7.8, y, 11, y)]),
  ...[0.06, 0.2].map(x => rule(x, 3.4, x, 7.74)),
  door(7.09, 3.2, 0.9, Math.PI * 1.25), door(7.09, 6.1, 1, Math.PI * 1.25), door(10.2, 3.3, 0.9, -Math.PI / 4),
  // Kitchen, dining, living.
  item(0.26, 0.26, 5.1, 0.95), item(0.7, 0.4, 1.4, 0.8, SEA), round(2.4, 0.45, 0.32, INK), round(2.85, 0.45, 0.32, INK), item(1, 1.7, 3.5, 2.5, WOOD),
  ...[4.8, 5.3, 5.8].flatMap(x => [item(x, 1.36, x + 0.4, 1.76, SUN), item(x, 2.84, x + 0.4, 3.24, SUN)]), item(4.65, 1.8, 6.35, 2.8, WOOD),
  item(1.9, 4.9, 5.9, 7, '#ffd3c6'), item(2.5, 4.3, 5.3, 5.3, SEA), rule(2.5, 4.55, 5.3, 4.55), rule(3.9, 4.55, 3.9, 5.3), item(3.2, 5.8, 4.6, 6.5, WOOD), item(0.8, 5.5, 1.6, 6.4, CORAL),
  round(0.5, 3.7, 0.8, LEAF), round(0.75, 3.95, 0.3, '#69b56b'),
  // Washroom.
  item(7.4, 0.4, 9.3, 1.2), round(7.6, 0.52, 0.55, SEA), item(10.9, 0.45, 11.6, 1.3), round(11.02, 0.62, 0.46, SEA), item(9.9, 2.3, 11.6, 3.05, SEA),
];

/** Written in the empty room, on your board only, until you draw something. */
const HINT: Mark[] = ['drag here to', 'add a bed'].map((text, i) => ({ kind: 'text', at: [px(9.46) - [58, 45][i], py(5.5) + i * 28], text, size: 19, color: THEM }));

type Pen = { tool: ToolId; color: number };

function markFrom({ tool, color }: Pen, points: Point[], seed: number): Mark | null {
  const a = points[0];
  const b = points[points.length - 1];
  const { fill, line } = COLORS[color];
  if (tool === 'pen') return points.length > 1 ? { kind: 'pen', points, color: line, seed, width: 1 } : null;
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) return null;
  if (tool === 'arrow') return { kind: 'arrow', from: a, to: b, color: line, seed };
  return { kind: tool, box: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])], color: INK, fill, fillStyle: 'solid', seed };
}

/** What the other person does about your first shape: ring it, and say so underneath the plan. */
function reply(points: Point[]): Mark[] {
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const [x, y, r, b] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const left = Math.max(20, Math.min(WORLD[0] - 130, (x + r) / 2 - 110));
  return [
    { kind: 'ellipse', box: [x - 14, y - 14, r - x + 28, b - y + 28], color: THEM, seed: 5 },
    { kind: 'text', at: [left, 430], text: 'love this', size: 21, color: THEM },
    { kind: 'arrow', from: [left + 88, 420], to: [(x + r) / 2 + 6, Math.min(b + 20, 408)], color: THEM, seed: 8 },
  ];
}

/** Two boards, one drawing. What you finish on yours arrives on theirs. */
const SharedBoard = () => {
  const mine = useRef<HTMLCanvasElement>(null);
  const theirs = useRef<HTMLCanvasElement>(null);
  const [pen, setPen] = useState<Pen>({ tool: 'rect', color: 0 });
  const state = useRef({
    placed: [] as Placed[],
    live: null as Point[] | null,
    seed: 11,
    replied: false,
    hint: true,
    run: () => {},
  });

  useEffect(() => {
    const s = state.current;
    const font = pencil.style.fontFamily;
    let frame = 0;
    const hint = HINT.map(ink);
    s.placed = STARTER.map(mark => ({ inked: ink(mark), since: -1e6, theirs: false }));

    const render = () => {
      frame = 0;
      const now = performance.now();
      let moving = Boolean(s.live);
      for (const [canvas, isMine] of [
        [mine.current, true],
        [theirs.current, false],
      ] as const) {
        if (!canvas) continue;
        const view = fit(canvas, isMine ? WORLD : [WORLD[0], WORLD[1] - TOP]);
        view.clear();
        if (!isMine) view.ctx.translate(0, -TOP);
        for (const p of s.placed) {
          // As in the app: you watch your own hand draw, and each finished
          // shape arrives whole on the other board.
          const t = (now - p.since) / 600;
          const shown = isMine === p.theirs ? (t >= 1 ? 1 : 0) : p.theirs ? t : 1;
          if (t < 1) moving = true;
          paint(view.ctx, p.inked, Math.min(1, shown), font, 1.15 / view.scale);
        }
        if (isMine && s.hint && !s.live) for (const one of hint) paint(view.ctx, one, 1, font, 1.15 / view.scale);
        if (isMine && s.live) {
          const mark = markFrom(penRef.current, s.live, s.seed);
          if (mark) paint(view.ctx, ink(mark), 1, font, 1.15 / view.scale);
        }
      }
      if (moving) s.run();
    };
    s.run = () => {
      frame ||= requestAnimationFrame(render);
    };
    document.fonts.load(`500 32px ${font}`).finally(s.run);
    const resized = new ResizeObserver(s.run);
    if (mine.current) resized.observe(mine.current);
    if (theirs.current) resized.observe(theirs.current);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
    };
  }, []);

  // The frame loop reads the pen without starting again when it changes.
  const penRef = useRef<Pen>(pen);
  useEffect(() => {
    penRef.current = pen;
  }, [pen]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(box.width / WORLD[0], box.height / WORLD[1]);
    return [
      (e.clientX - box.left - (box.width - WORLD[0] * scale) / 2) / scale,
      (e.clientY - box.top - (box.height - WORLD[1] * scale) / 2) / scale,
    ];
  };

  const finish = () => {
    const s = state.current;
    const points = s.live;
    s.live = null;
    const mark = points && markFrom(pen, points, s.seed);
    if (mark && points) {
      const now = performance.now();
      s.placed.push({ inked: ink(mark), since: now - 560, theirs: false });
      s.seed += 1;
      s.hint = false;
      if (!s.replied) {
        s.replied = true;
        reply(points).forEach((one, i) => s.placed.push({ inked: ink(one), since: now + 1300 + i * 700, theirs: true }));
      }
    }
    s.run();
  };

  const wipe = () => {
    const s = state.current;
    s.placed = [];
    s.replied = false;
    s.hint = false;
    s.run();
  };

  return (
    <div className='lp-shared'>
      <figure className='lp-screen' data-yours=''>
        <div className='lp-tools' role='group' aria-label='Drawing tools'>
          {TOOLS.map(({ id, key, label, Icon }) => (
            <button key={id} type='button' aria-label={label} aria-pressed={pen.tool === id} onClick={() => setPen({ ...pen, tool: id })}>
              <Icon size={17} aria-hidden='true' />
              <kbd aria-hidden='true'>{key}</kbd>
            </button>
          ))}
          <hr />
          {COLORS.map(({ name, fill }, i) => (
            <button key={name} type='button' data-color='' aria-label={name} aria-pressed={pen.color === i} onClick={() => setPen({ ...pen, color: i })}>
              <span style={{ background: fill }} />
            </button>
          ))}
          <hr />
          <button type='button' aria-label='Clear both boards' data-clear='' onClick={wipe}>
            <Trash size={16} aria-hidden='true' />
          </button>
        </div>
        <canvas
          ref={mine}
          aria-label='Your board. Drag on it to draw.'
          onPointerDown={e => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            state.current.live = [point(e)];
          }}
          onPointerMove={e => {
            const { live, run } = state.current;
            if (!live) return;
            live.push(point(e));
            run();
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
        />
        <figcaption>Your board</figcaption>
      </figure>
      <figure className='lp-screen' data-theirs=''>
        <canvas ref={theirs} role='img' aria-label='Their board, showing everything you draw.' />
        <figcaption>Their board</figcaption>
      </figure>
    </div>
  );
};

export default SharedBoard;
