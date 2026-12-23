import type { Mark, Point, Style } from './ink';

/* Every drawing on the page, made only with the canvas's own tools. */

const INK = '#17233f';
const VIOLET = '#6965db';

export type Sketch = { world: [number, number]; marks: Mark[] };

type Look = Partial<Style>;
const rect = (x: number, y: number, w: number, h: number, look: Look = {}): Mark => ({ kind: 'rect', box: [x, y, w, h], color: INK, ...look });
const ellipse = (x: number, y: number, w: number, h: number, look: Look = {}): Mark => ({ kind: 'ellipse', box: [x, y, w, h], color: INK, ...look });
const diamond = (x: number, y: number, w: number, h: number, look: Look = {}): Mark => ({ kind: 'diamond', box: [x, y, w, h], color: INK, ...look });
const line = (x1: number, y1: number, x2: number, y2: number, look: Look = {}): Mark => ({ kind: 'line', from: [x1, y1], to: [x2, y2], color: INK, ...look });
const arrow = (x1: number, y1: number, x2: number, y2: number, look: Look = {}): Mark => ({ kind: 'arrow', from: [x1, y1], to: [x2, y2], color: INK, ...look });
const text = (x: number, y: number, words: string, size = 22, color: string = INK): Mark => ({ kind: 'text', at: [x, y], text: words, size, color });

const PAPER = { fill: '#ffffff', fillStyle: 'solid' } as const;
/** Boxes are filled white, so they read as paper on the coloured page. */
const seeded = (world: [number, number], marks: Mark[]): Sketch => ({
  world,
  marks: marks.flatMap((mark, i): Mark[] => {
    const one = { ...mark, seed: i + 5 };
    if (!('box' in one) || one.fillStyle === 'solid') return [one];
    return one.fill ? [{ ...one, ...PAPER, color: 'transparent' }, one] : [{ ...one, ...PAPER }];
  }),
});
const move = (dx: number, dy: number, marks: Mark[]): Mark[] =>
  marks.map(mark => {
    if ('box' in mark) return { ...mark, box: [mark.box[0] + dx, mark.box[1] + dy, mark.box[2], mark.box[3]] };
    if ('from' in mark) return { ...mark, from: [mark.from[0] + dx, mark.from[1] + dy], to: [mark.to[0] + dx, mark.to[1] + dy] };
    if ('at' in mark) return { ...mark, at: [mark.at[0] + dx, mark.at[1] + dy] };
    return { ...mark, points: mark.points.map(([x, y]): Point => [x + dx, y + dy]) };
  });

const flat = (fill: string): Look => ({ fill, fillStyle: 'solid' });
/** The same colours as the house at the top. */
const SUN = flat('#ffd55c');
const CORAL = flat('#ff9f86');
const SEA = flat('#9cc4ff');
const LEAF = flat('#a9dba0');
const thin: Look = { width: 1 };

/* ── A compiler, across a wide board or down a narrow one ── */
const source = [
  rect(0, 0, 230, 176),
  rect(0, 0, 230, 32, SEA),
  ...[14, 30, 46].map(x => ellipse(x, 12, 9, 9, thin)),
  text(18, 68, 'fn add(a, b) {'),
  text(44, 102, 'a + b'),
  text(18, 136, '}'),
  text(82, 214, 'source'),
];
const tokens = [
  ...['fn', 'add', 'a', '+', 'b'].flatMap((word, i): Mark[] => {
    const [x, y] = [(i % 3) * 70 + (i > 2 ? 35 : 0), i > 2 ? 88 : 24];
    return [rect(x, y, 60, 48, word === '+' ? CORAL : i < 2 ? SEA : LEAF), text(x + (word.length > 2 ? 11 : word.length > 1 ? 18 : 23), y + 32, word, 22)];
  }),
  text(66, 214, 'tokens'),
];
const parsed = [
  line(100, 56, 100, 70), line(86, 106, 54, 134), line(114, 106, 146, 134),
  ellipse(66, 8, 68, 48, SEA), text(80, 40, 'add'),
  ellipse(74, 68, 52, 44, CORAL), text(93, 98, '+'),
  ellipse(20, 132, 52, 44, LEAF), text(40, 162, 'a'),
  ellipse(128, 132, 52, 44, LEAF), text(147, 162, 'b'),
  text(80, 214, 'tree'),
];
const chip = [
  rect(18, 8, 164, 164, SUN),
  rect(54, 44, 92, 92, { fill: VIOLET, fillStyle: 'cross-hatch' }),
  ...[0, 1, 2, 3].flatMap(i => [line(0, 38 + i * 34, 18, 38 + i * 34), line(182, 38 + i * 34, 200, 38 + i * 34)]),
  ellipse(28, 18, 10, 10, thin),
  text(30, 214, 'machine code'),
];
export const COMPILER = seeded([1160, 226], [...move(4, 4, source), arrow(248, 92, 300, 92), ...move(322, 4, tokens), arrow(552, 92, 604, 92), ...move(624, 4, parsed), arrow(838, 92, 890, 92), ...move(940, 4, chip)]);
export const COMPILER_TALL = seeded([500, 530], [...move(4, 4, source), arrow(246, 92, 278, 92), ...move(296, 4, tokens), arrow(398, 232, 398, 272), ...move(298, 290, parsed), arrow(288, 378, 236, 378), ...move(20, 290, chip)]);

/* ── A network ── */
export const NETWORK = seeded(
  [540, 372],
  [
    rect(26, 40, 122, 78), rect(38, 51, 98, 56, SEA), rect(8, 118, 158, 13), text(50, 158, 'laptop'),
    rect(62, 214, 52, 92, LEAF), line(80, 292, 96, 292), text(56, 336, 'phone'),
    arrow(176, 98, 222, 138), arrow(126, 246, 222, 200),
    diamond(214, 118, 108, 104, CORAL), text(236, 254, 'router'),
    arrow(320, 142, 374, 100), arrow(320, 198, 382, 246),
    ...[34, 74, 114].flatMap(y => [rect(390, y, 130, 32), ellipse(402, y + 11, 10, 10, LEAF), line(470, y + 16, 506, y + 16, thin)]),
    text(420, 176, 'servers'),
    ellipse(400, 286, 110, 28, SUN), rect(400, 228, 110, 72, { ...SUN, color: 'transparent' }), line(400, 228, 400, 300), line(510, 228, 510, 300), ellipse(400, 214, 110, 28),
    text(410, 344, 'database'),
  ],
);

/* ── A transaction on Solana ── */
export const SOLANA = seeded(
  [540, 372],
  [
    rect(10, 60, 122, 82, CORAL), rect(88, 86, 44, 30, SUN), text(38, 172, 'wallet'),
    arrow(144, 100, 196, 100), text(148, 86, 'sign', 19),
    rect(208, 50, 118, 100, SEA), text(222, 38, 'program'),
    arrow(338, 84, 386, 58), arrow(338, 118, 386, 144),
    rect(396, 28, 134, 56), text(414, 63, 'you  -1'),
    rect(396, 118, 134, 56, LEAF), text(406, 153, 'friend  +1'),
    arrow(267, 160, 267, 226),
    ...[0, 1, 2, 3].flatMap(i => {
      const x = 12 + i * 110;
      return [rect(x, 240, 78, 62, i === 2 ? SUN : i === 3 ? { line: 'dashed' } : {}), ...(i < 3 ? [line(x + 78, 271, x + 110, 271)] : [])];
    }),
    text(28, 336, '407'), text(138, 336, '408'), text(222, 336, 'slot 409'), text(366, 336, 'next'),
  ],
);
