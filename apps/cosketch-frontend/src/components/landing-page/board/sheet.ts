import { at, box, build, CORAL, FLOOR, flat, glazing, INK, line, PAPER, person, ruled, SEA, shift, SUN, toned, tree, wall, WOOD, drawn, T } from './house';
import type { Mark, Point } from './ink';

/*
 * The foot of the page: a blank sheet the size of a house. One end of the plan
 * has already gone up, and a pencil is still drawing the other.
 */

const VIOLET = '#6965db';
const stroke = (a: Point, b: Point): Mark => line([...a, 0], [...b, 0], { color: VIOLET, width: 4 });
const faint = (a: Point, b: Point): Mark => line([...a, 0], [...b, 0], { color: '#8fa6cc', line: 'dashed', width: 2 });

/** A pencil standing on its point, leaning to the right. */
function pencil([x, y]: Point): Mark[] {
  const lean = Math.PI * 0.17;
  const [ux, uy] = [Math.sin(lean), -Math.cos(lean)];
  // `along` runs up from the point, `across` to its right.
  const p = (along: number, across: number): Point => [x + ux * along - uy * across, y + uy * along + ux * across];
  const part = (points: Point[], fill: string): Mark => ({ kind: 'polygon', points, color: INK, width: 2, fill, fillStyle: 'solid' });
  const band = (from: number, to: number, left: number, right: number) => [p(from, left), p(to, left), p(to, right), p(from, right)];
  return [
    part([p(0, 0), p(52, -19), p(52, 19)], '#ffe3bd'),
    part([p(0, 0), p(17, -6), p(17, 6)], INK),
    part(band(52, 270, -19, -6), '#ffe48f'),
    part(band(52, 270, -6, 8), SUN[0]),
    part(band(52, 270, 8, 19), SUN[1]),
    part(band(270, 292, -20, 20), '#d9e2f3'),
    part(band(292, 326, -19, 19), CORAL[0]),
  ];
}

const paper = drawn({ ...box(0, 0, 15, 10.4, 0.16, -0.16), tone: [PAPER, '#b9c9ea'] }, 0);

const marks: Mark[] = [
  ...paper,
  // The part that is up.
  flat(1.6, 1.6, 6.8, 8.4, 0, { fill: FLOOR }),
  ...ruled(1.8, 1.8, 6.8, 8.2, 0.5, 'x', 0),
  flat(2.6, 4.2, 5.8, 7, 0, { fill: '#ffc9b8' }),
  // The part that is still a line.
  stroke([6.8, 1.6], [13.2, 1.6]),
  stroke([13.2, 1.6], [13.2, 8.4]),
  stroke([13.2, 8.4], [10.4, 8.4]),
  faint([10.4, 8.4], [6.8, 8.4]),
  stroke([9.6, 1.6], [9.6, 4.4]),
  stroke([11, 4.4], [13.2, 4.4]),
  ...build(
    [
      wall(1.6, 1.6, 3, 1.6 + T), glazing(3, 1.68, 5, 1.8, 3), wall(5, 1.6, 6.8, 1.6 + T),
      wall(1.6, 1.6 + T, 1.6 + T, 4), glazing(1.68, 4, 1.8, 6.6, 3), wall(1.6, 6.6, 1.6 + T, 8.4),
      wall(1.6 + T, 8.14, 2.8, 8.4), glazing(2.8, 8.22, 5.4, 8.34, 4), wall(5.4, 8.14, 6.8, 8.4),
      wall(6.54, 1.6 + T, 6.8, 3.6), wall(6.54, 5.4, 6.8, 8.14),
      ...toned(SEA, box(2.8, 4.2, 5.6, 4.45, 0.75), box(2.8, 4.45, 4.2, 5.2, 0.4), box(4.2, 4.45, 5.6, 5.2, 0.4)),
      ...toned(WOOD, box(3.5, 5.8, 4.9, 6.4, 0.3), box(2.2, 2.1, 5.2, 2.7, 0.8)),
    ],
    0,
  ),
  ...tree(0.7, 9.4, 215, 77),
  ...person(8.4, 6.2, 0, CORAL[1]),
  ...person(12, 6.6, 0, SUN[0]),
  ...pencil(at([10.4, 8.4, 0])),
];

export const SHEET = { world: [930, 540] as [number, number], marks: shift(marks, 400, 18) };

/** For a page that is not there: the same sheet, with the plan rubbed out. */
const rubbed: Mark[] = [
  ...paper,
  faint([1.6, 1.6], [13.2, 1.6]), faint([13.2, 1.6], [13.2, 8.4]), faint([13.2, 8.4], [9.8, 8.4]), faint([1.6, 1.6], [1.6, 8.4]), faint([1.6, 8.4], [5.2, 8.4]), faint([6.8, 1.6], [6.8, 4.4]),
  // What is left of it, and the rubber.
  ...[[4.4, 9.2], [5.3, 9.7], [9.9, 9.1], [10.8, 8.9], [10.4, 9.7]].flatMap(([x, y]) => drawn({ ...box(x, y, x + 0.22, y + 0.16, 0.08), tone: CORAL }, 0)),
  ...person(4.3, 4.6, 0, SEA[1]),
  ...build([{ ...box(5.6, 6.6, 7.4, 8.8, 1.3), tone: CORAL }, { ...box(7.4, 6.6, 9.4, 8.8, 1.3), tone: SEA }], 0),
  ...person(11.4, 5.4, 0, SUN[0]),
];
export const LOST = { world: [930, 540] as [number, number], marks: shift(rubbed, 400, 10) };
