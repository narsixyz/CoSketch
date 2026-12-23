import type { Mark, Point, Style } from './ink';

/*
 * The house in the hero, floor by floor. It is worked out in metres on an
 * isometric grid, but what comes out is only what the app can draw: polygons,
 * lines, ellipses and text.
 */

const UNIT = 40;
const COS = Math.cos(Math.PI / 6) * UNIT;
const SIN = UNIT / 2;
export const INK = '#17233f';
const SHADE = '#d9e2f3';
export const PAPER = '#ffffff';
const NONE = 'transparent';
const ORANGE = '#e8502c';
const BLUE = '#2456e6';

/** Each material as it looks in the light, and on the side in shade. */
type Tone = [light: string, shade: string];
const GRASS: Tone = ['#c9e7bd', '#93c485'];
export const WOOD: Tone = ['#ffdca6', '#eab872'];
export const CORAL: Tone = ['#ff9f86', '#ea7459'];
export const SUN: Tone = ['#ffd55c', '#eeb32f'];
export const SEA: Tone = ['#9cc4ff', '#6a9bee'];
const PANEL: Tone = ['#5474e6', '#3552bd'];
const LEAF: Tone = ['#8fcf86', '#5fae63'];
export const FLOOR = '#fff1d8';
const TILE = '#e4f3f2';
const WATER = '#a9d8ff';

type P3 = [x: number, y: number, z: number];
/** x runs down to the right, y down to the left, z up. */
export const at = ([x, y, z]: P3): Point => [(x - y) * COS, (x + y) * SIN - z * UNIT];

type Look = Partial<Style>;
const fine: Look = { width: 1 };
const polygon = (points: P3[], look: Look = {}): Mark => ({ kind: 'polygon', points: points.map(at), color: INK, width: 1, fillStyle: 'solid', ...look });
export const line = (a: P3, b: P3, look: Look = {}): Mark => ({ kind: 'line', from: at(a), to: at(b), color: INK, width: 1, ...look });
export const flat = (x1: number, y1: number, x2: number, y2: number, z: number, look?: Look) => polygon([[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]], look);

/** Floorboards, paving, water: parallel lines, lighter than anything built. */
export const ruled = (x1: number, y1: number, x2: number, y2: number, step: number, along: 'x' | 'y', z: number, color = '#dcc59d'): Mark[] => {
  const out: Mark[] = [];
  if (along === 'x') for (let y = y1 + step; y < y2 - 0.05; y += step) out.push(line([x1, y, z], [x2, y, z], { color }));
  else for (let x = x1 + step; x < x2 - 0.05; x += step) out.push(line([x, y1, z], [x, y2, z], { color }));
  return out;
};

/* ── Solids ── */
type Solid = { from: P3; to: P3; top?: 'cut' | 'paper'; glass?: number; tone?: Tone };
const CUT = 1.15;
export const T = 0.26;
export const box = (x1: number, y1: number, x2: number, y2: number, h: number, z = 0, top?: Solid['top']): Solid => ({ from: [x1, y1, z], to: [x2, y2, z + h], top });
/** Walls are cut a little above the floor, as in a plan, and inked there. */
export const wall = (x1: number, y1: number, x2: number, y2: number) => box(x1, y1, x2, y2, CUT, 0, 'cut');
export const glazing = (x1: number, y1: number, x2: number, y2: number, bays: number): Solid => ({ ...box(x1, y1, x2, y2, CUT), glass: bays });

export const toned = (tone: Tone, ...solids: Solid[]): Solid[] => solids.map(s => ({ tone, ...s }));

const raise = (z: number, [x, y, h]: P3): P3 => [x, y, h + z];

export function drawn({ from: [x1, y1, z1], to: [x2, y2, z2], top, glass, tone = [PAPER, SHADE] }: Solid, lift: number): Mark[] {
  const p = (x: number, y: number, z: number) => raise(lift, [x, y, z]);
  if (glass) {
    const alongX = x2 - x1 > y2 - y1;
    const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
    const post = (t: number, z: number) => (alongX ? p(x1 + (x2 - x1) * t, my, z) : p(mx, y1 + (y2 - y1) * t, z));
    return [
      line(post(0, z2), post(1, z2), { width: 2 }),
      line(post(0, z1), post(1, z1), fine),
      ...Array.from({ length: glass + 1 }, (_, i) => line(post(i / glass, z1), post(i / glass, z2), fine)),
    ];
  }
  // White all round, one side in shade, then the outline and the near edges.
  const outline = [p(x1, y1, z2), p(x2, y1, z2), p(x2, y1, z1), p(x2, y2, z1), p(x1, y2, z1), p(x1, y2, z2)];
  const lid = [p(x1, y1, z2), p(x2, y1, z2), p(x2, y2, z2), p(x1, y2, z2)];
  return [
    polygon(outline, { fill: tone[0], color: NONE }),
    polygon([p(x2, y1, z1), p(x2, y2, z1), p(x2, y2, z2), p(x2, y1, z2)], { fill: tone[1], color: NONE }),
    ...(top === 'cut' ? [polygon(lid, { fill: INK })] : []),
    polygon(outline),
    line(p(x2, y2, z2), p(x2, y2, z1), fine),
    ...(top === 'cut' ? [] : [line(p(x2, y2, z2), p(x1, y2, z2), fine), line(p(x2, y2, z2), p(x2, y1, z2), fine)]),
  ];
}

const clears = (a: Solid, b: Solid) => a.to[0] <= b.from[0] + 1e-6 || a.to[1] <= b.from[1] + 1e-6 || a.to[2] <= b.from[2] + 1e-6;
function overlaps(a: Solid, b: Solid) {
  const span = ({ from, to }: Solid) => [from[0] - to[1], to[0] - from[1], from[0] + from[1] - 2 * to[2], to[0] + to[1] - 2 * from[2]];
  const [p, q] = [span(a), span(b)];
  return p[0] < q[1] && q[0] < p[1] && p[2] < q[3] && q[2] < p[3];
}

/** Back to front, so nearer things are drawn over what is behind them. */
function ordered(solids: Solid[]) {
  const out: Solid[] = [];
  const seen = new Set<Solid>();
  const visit = (s: Solid) => {
    if (seen.has(s)) return;
    seen.add(s);
    for (const other of solids) if (other !== s && overlaps(other, s) && clears(other, s) && !clears(s, other)) visit(other);
    out.push(s);
  };
  [...solids].sort((a, b) => a.from[0] + a.from[1] + a.from[2] - b.from[0] - b.from[1] - b.from[2]).forEach(visit);
  return out;
}
export const build = (solids: Solid[], lift: number) => ordered(solids).flatMap(s => drawn(s, lift));

/* ── Furniture ── */
const table = (x1: number, y1: number, x2: number, y2: number): Solid => ({ ...box(x1, y1, x2, y2, 0.7), tone: WOOD });
const stool = (x: number, y: number): Solid => ({ ...box(x, y, x + 0.42, y + 0.42, 0.42), tone: SUN });
const bed = (x: number, y: number, tone: Tone): Solid[] => [
  ...toned(WOOD, box(x, y, x + 1.7, y + 0.14, 0.9)),
  ...toned(tone, box(x, y + 0.14, x + 1.7, y + 2.15, 0.42)),
  box(x + 0.12, y + 0.22, x + 0.76, y + 0.66, 0.1, 0.42),
  box(x + 0.94, y + 0.22, x + 1.58, y + 0.66, 0.1, 0.42),
];

/* ── Things that stand on the ground ── */
export function person(x: number, y: number, z: number, shirt: string): Mark[] {
  const [px, py] = at([x, y, z]);
  const u = 6;
  const cut = (points: Point[], fill: string): Mark => ({ kind: 'polygon', points: points.map(([dx, dy]): Point => [px + dx * u, py - dy * u]), color: INK, width: 1, fill, fillStyle: 'solid' });
  return [
    cut([[-1, 4.4], [1, 4.4], [0.9, 0], [0.25, 0], [0, 3.6], [-0.35, 0], [-1, 0]], INK),
    cut([[-1.4, 7.9], [1.4, 7.9], [1.7, 4.3], [-1.7, 4.3]], shirt),
    { kind: 'ellipse', box: [px - 0.85 * u, py - 10 * u, 1.7 * u, 1.8 * u], color: INK, width: 1, fill: INK, fillStyle: 'solid' },
  ];
}

/** A tree: one line for each limb, thinner as it climbs, and then the leaves. */
export function tree(x: number, y: number, height: number, seed: number): Mark[] {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: Mark[] = [];
  const leaves: Mark[] = [];
  const grow = (from: Point, angle: number, length: number, depth: number) => {
    const to: Point = [from[0] + Math.sin(angle) * length, from[1] - Math.cos(angle) * length];
    out.push({ kind: 'line', from, to, color: '#6d4632', width: depth < 1 ? 4 : depth < 3 ? 2 : 1 });
    if (depth > 3) {
      const size = 13 + random() * 13;
      const [light, shade] = LEAF;
      leaves.push({ kind: 'ellipse', box: [to[0] - size / 2, to[1] - size / 2, size, size * 0.86], color: '#3f8a4c', width: 1, fill: random() > 0.4 ? light : shade, fillStyle: 'solid' });
    }
    if (depth === 5) return;
    for (const side of [-1, 1]) grow(to, angle * 0.92 + side * (0.22 + random() * 0.3), length * (0.68 + random() * 0.15), depth + 1);
  };
  grow(at([x, y, 0]), (random() - 0.5) * 0.08, height * 0.27, 0);
  return [...out, ...leaves];
}

/* ── Floor by floor ── */
const UP = 4.7;
const ROOF = 9.7;

const ground: Mark[] = [
  ...drawn({ ...box(-2.6, -1.2, 14.6, 10.8, 0.35, -0.35), tone: GRASS }, 0),
  flat(0, 0, 12, 8, 0, { fill: FLOOR }),
  flat(7.2, T, 11.74, 3.2, 0, { fill: TILE, color: NONE }),
  ...ruled(T, T, 6.9, 7.8, 0.5, 'x', 0),
  ...ruled(7.3, T, 11.7, 3.2, 0.74, 'x', 0, '#a9cfcc'),
  ...ruled(7.3, T, 11.7, 3.2, 0.74, 'y', 0, '#a9cfcc'),
  flat(3.1, 4.7, 6.5, 7.1, 0, { fill: '#ffc9b8' }),
  // The pool, and stepping stones to the door.
  flat(0.6, 8.9, 8, 10.3, 0, { fill: WATER, color: NONE }),
  flat(0.6, 8.9, 8, 10.3, 0, { fill: BLUE, fillStyle: 'hachure' }),
  ...[0, 1, 2].map(i => flat(12.4 + i * 0.72, 4.4, 12.9 + i * 0.72, 5.6, 0, { fill: PAPER })),
  ...build(
    [
      wall(0, 0, 3, T), glazing(3, 0.08, 4.6, 0.2, 2), wall(4.6, 0, 12, T),
      wall(0, T, T, 3.2), glazing(0.08, 3.2, 0.2, 7.74, 4), wall(0, 7.74, 0.5, 8),
      glazing(0.5, 7.82, 6.8, 7.94, 6), wall(6.8, 7.74, 7.7, 8), glazing(7.7, 7.82, 11, 7.94, 3), wall(11, 7.74, 12, 8),
      wall(11.74, T, 12, 4.4), wall(11.74, 5.6, 12, 7.74),
      wall(7, T, 7.2, 2.3), wall(7, 3.2, 7.2, 5), wall(7, 6.1, 7.2, 7.74), wall(7.2, 3.2, 10.2, 3.4), wall(11, 3.2, 11.74, 3.4),
      // Kitchen, table, sofa.
      ...toned(WOOD, box(0.4, 0.4, 4.2, 1, 0.85), box(1, 2.1, 3.4, 2.9, 0.85)),
      table(4.4, 1.6, 6.2, 2.7), stool(4.6, 3), stool(5.4, 3),
      ...toned(SEA, box(3.4, 4.5, 6.2, 4.75, 0.75), box(3.4, 4.75, 4.8, 5.5, 0.4), box(4.8, 4.75, 6.2, 5.5, 0.4)),
      ...toned(WOOD, box(4.1, 6, 5.5, 6.6, 0.3)), ...toned(CORAL, box(1.4, 5.2, 2.1, 5.9, 0.4), box(1.2, 5.2, 1.4, 5.9, 0.75)),
      // Stair and study.
      ...Array.from({ length: 6 }, (_, i) => box(7.6 + i * 0.36, 3.6, 7.96 + i * 0.36, 4.7, 0.19 * (i + 1))),
      table(8.4, 6.4, 10.1, 7.1), stool(9, 5.8), box(7.5, 0.4, 9.2, 1, 0.85),
      ...toned(LEAF, box(12.7, 6.6, 13.2, 9, 0.4), box(9.2, 9, 11.8, 9.6, 0.4)),
    ],
    0,
  ),
  ...tree(-1.6, 9.6, 230, 77),
  ...person(9, 10.2, 0, CORAL[1]),
  ...person(13.9, 5, 0, SUN[0]),
  ...tree(14, 1.2, 240, 21),
];

const upper: Mark[] = [
  ...[[0, 8], [12, 0]].map(([x, y]) => line([x, y, CUT], [x, y, UP - 0.35], { line: 'dashed' })),
  ...drawn(box(0, 0, 12, 8, 0.35, -0.35), UP),
  flat(0, 0, 8.86, 8, UP, { fill: FLOOR }),
  flat(8.86, 0, 12, 8, UP, { fill: WOOD[0] }),
  ...ruled(T, T, 8.6, 7.7, 0.5, 'x', UP),
  ...ruled(8.9, 0, 12, 8, 0.36, 'y', UP, '#dba95f'),
  // The way down.
  flat(5.2, 3.5, 8, 4.6, UP, { fill: SHADE }),
  ...ruled(5.2, 3.5, 8, 4.6, 0.4, 'y', UP, INK),
  ...build(
    [
      wall(0, 0, 1.2, T), glazing(1.2, 0.08, 3.4, 0.2, 2), wall(3.4, 0, 8.86, T),
      wall(0, T, T, 1.4), glazing(0.08, 1.4, 0.2, 2.9, 2), wall(0, 2.9, T, 5), glazing(0.08, 5, 0.2, 7.2, 3), wall(0, 7.2, T, 8),
      wall(T, 7.74, 0.9, 8), glazing(0.9, 7.82, 3.7, 7.94, 3), wall(3.7, 7.74, 5, 8), glazing(5, 7.82, 8, 7.94, 3), wall(8, 7.74, 8.86, 8),
      wall(8.6, T, 8.86, 3.2), glazing(8.68, 3.2, 8.8, 7.74, 4),
      wall(4.4, T, 4.6, 2.2), wall(T, 3.2, 3.2, 3.4), wall(4.6, 3, 5.6, 3.2), wall(6.6, 3, 8.6, 3.2),
      wall(4.4, 4.8, 4.6, 7.74), wall(T, 4.6, 3.3, 4.8), wall(4.6, 4.8, 7.4, 5),
      ...bed(1.1, 0.4, SEA), ...bed(1.3, 5, CORAL), ...bed(5.8, 5.1, SUN),
      box(4.8, 0.45, 5.6, 2.1, 0.5), box(6.9, 0.4, 8.3, 1, 0.8),
      glazing(8.9, 7.86, 11.95, 7.95, 4), glazing(11.88, 0.1, 11.97, 7.86, 8),
      ...toned(CORAL, box(9.5, 1.2, 11.1, 1.8, 0.3), box(9.5, 2.3, 11.1, 2.9, 0.3)), table(9.6, 5.2, 10.9, 6.3), stool(10, 4.5),
    ],
    UP,
  ),
  ...person(11, 4.2, UP, SEA[1]),
];

const skylight = (x1: number, y1: number, x2: number, y2: number, h: number): Mark[] => [
  ...drawn(box(x1, y1, x2, y2, h), ROOF),
  flat(x1 + 0.2, y1 + 0.2, x2 - 0.2, y2 - 0.2, ROOF + h, { fill: WATER }),
  flat(x1 + 0.2, y1 + 0.2, x2 - 0.2, y2 - 0.2, ROOF + h, { fill: BLUE, fillStyle: 'hachure' }),
];
const roof: Mark[] = [
  ...[[0, 8, CUT], [8.8, 0, CUT]].map(([x, y, z]) => line([x, y, UP + z], [x, y, ROOF - 0.4], { line: 'dashed' })),
  ...drawn(box(-0.4, -0.4, 9.3, 8.4, 0.42, -0.42), ROOF),
  flat(-0.1, -0.1, 9, 8.1, ROOF, fine),
  ...ruled(-0.1, -0.1, 9, 8.1, 0.65, 'y', ROOF, '#c9d5ea'),
  ...skylight(1, 0.9, 2.6, 2.9, 0.35),
  ...skylight(3.3, 0.9, 4.9, 2.9, 0.35),
  ...drawn({ ...box(6.7, 0.8, 7.7, 1.8, 1.2), tone: CORAL }, ROOF),
  ...drawn(box(6.95, 1.05, 7.45, 1.55, 0.25, 1.2, 'cut'), ROOF),
  ...skylight(5.6, 3.6, 8.1, 5.1, 0.55),
  ...[0, 1, 2].flatMap(i =>
    [0, 1].flatMap(j => {
      const [x, y] = [0.8 + i * 1.3, 4.5 + j * 1.6];
      return [...drawn({ ...box(x, y, x + 1.15, y + 1.45, 0.12), tone: PANEL }, ROOF), line([x + 0.58, y, ROOF + 0.12], [x + 0.58, y + 1.45, ROOF + 0.12], { color: '#c6d3ff' }), line([x, y + 0.72, ROOF + 0.12], [x + 1.15, y + 0.72, ROOF + 0.12], { color: '#c6d3ff' })];
    }),
  ),
];

export const shift = (marks: Mark[], dx: number, dy: number): Mark[] => {
  const go = ([x, y]: Point): Point => [x + dx, y + dy];
  return marks.map((mark, i): Mark => {
    const seed = i + 3;
    if ('box' in mark) return { ...mark, seed, box: [mark.box[0] + dx, mark.box[1] + dy, mark.box[2], mark.box[3]] };
    if ('points' in mark) return { ...mark, seed, points: mark.points.map(go) };
    if ('from' in mark) return { ...mark, seed, from: go(mark.from), to: go(mark.to) };
    return { ...mark, seed, at: go(mark.at) };
  });
};

/** Two sheets: wide, with a drafter's levels to one side, and close for phones. */
function sheet(wide: boolean) {
  const world: [number, number] = wide ? [1500, 985] : [1040, 1040];
  const [cx, cy] = wide ? [700, 444] : [482, 494];
  const house = shift([...ground, ...upper, ...roof], cx, cy);
  const level = (z: number) => at([-2.6, 10.8, z])[1] + cy;
  const size = wide ? 25 : 42;
  const guide: Look = { color: '#8fa6cc', width: 1 };
  const levels: Mark[] = wide
    ? [[0, 'Ground'], [UP, 'First floor'], [ROOF, 'Roof']].flatMap(([z, name]): Mark[] => {
        const y = level(z as number);
        return [
          { kind: 'line', from: [40, y], to: [1460, y], color: INK, ...guide },
          { kind: 'text', at: [44, y - 12], text: name as string, size: 21, color: '#4a5a7d' },
        ];
      })
    : [];
  const stair = at([6.6, 4.05, UP]);
  const [sx, sy] = [stair[0] + cx, stair[1] + cy];
  const [nx, ny] = wide ? [1130, 300] : [704, 50];
  const notes: Mark[] = [
    { kind: 'ellipse', box: [sx - 84, sy - 52, 168, 104], color: ORANGE, width: wide ? 2 : 4 },
    { kind: 'text', at: [nx, ny], text: 'wider stair?', size, color: ORANGE },
    { kind: 'arrow', from: wide ? [nx - 12, ny - 4] : [nx + 96, ny + 78], to: [sx + 76, sy - 42], color: ORANGE, width: wide ? 2 : 4 },
    { kind: 'text', at: [nx + (wide ? 26 : 30), ny + (wide ? 42 : 52)], text: wide ? 'yes, by 20 cm' : 'yes, 20 cm', size, color: BLUE },
  ];
  return { world, marks: [...levels, ...house, ...notes.map((mark, i) => ({ ...mark, seed: i + 5 }))], quick: levels.length + house.length };
}

export const HOUSE = sheet(true);
export const HOUSE_CLOSE = sheet(false);
