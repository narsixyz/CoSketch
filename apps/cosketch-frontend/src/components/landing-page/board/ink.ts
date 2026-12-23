import getStroke from 'perfect-freehand';
import rough from 'roughjs';
import type { Drawable, Op, Options } from 'roughjs/bin/core';

/*
 * Draws the landing page's boards with the same two libraries as the app's
 * canvas (Rough.js for shapes, perfect-freehand for the pen), but keeps every
 * line as points, so a shape can be drawn part way and a pen can follow it.
 */

export type Point = [number, number];

/**
 * One thing drawn with one of the app's tools. There is nothing here the canvas
 * cannot do: keep it that way, so the page never promises more than the app.
 */
export type Style = {
  color: string;
  /** Thin, medium or thick. */
  width?: 1 | 2 | 4;
  roughness?: 0 | 1 | 2;
  fill?: string;
  fillStyle?: 'hachure' | 'solid' | 'cross-hatch';
  line?: 'solid' | 'dashed' | 'dotted';
  seed?: number;
};

export type Mark = Style &
  (
    | { kind: 'rect' | 'ellipse' | 'diamond'; box: [x: number, y: number, w: number, h: number] }
    | { kind: 'line' | 'arrow'; from: Point; to: Point }
    | { kind: 'pen' | 'polygon'; points: Point[] }
    | { kind: 'text'; at: Point; text: string; size: number }
  );

const DASHES = { solid: [], dashed: [10, 5], dotted: [2, 6] };

type Line = { points: Point[]; length: number; width: number; fill: boolean };

export type Inked = {
  mark: Mark;
  lines: Line[];
  solid: Point[][];
  /** Total distance the pen travels. */
  length: number;
};

const generator = rough.generator();

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function measure(points: Point[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i]);
  return total;
}

/** Rough.js operations as plain runs of points, one per time the pen lifts. */
function flatten(ops: Op[]) {
  const runs: Point[][] = [];
  let at: Point = [0, 0];
  for (const { op, data } of ops) {
    if (op === 'move') {
      at = [data[0], data[1]];
      runs.push([at]);
      continue;
    }
    const run = runs[runs.length - 1];
    if (op === 'lineTo') {
      at = [data[0], data[1]];
      run.push(at);
      continue;
    }
    const [ax, ay, bx, by, x, y] = data;
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      run.push([
        u * u * u * at[0] + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x,
        u * u * u * at[1] + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y,
      ]);
    }
    at = [x, y];
  }
  return runs;
}

function shape(mark: Mark, o: Options): Drawable[] {
  switch (mark.kind) {
    case 'polygon':
      return [generator.polygon(mark.points, o)];
    case 'rect':
      return [generator.rectangle(...mark.box, o)];
    case 'ellipse': {
      const [x, y, w, h] = mark.box;
      return [generator.ellipse(x + w / 2, y + h / 2, w, h, o)];
    }
    case 'diamond': {
      const [x, y, w, h] = mark.box;
      return [
        generator.polygon(
          [
            [x + w / 2, y],
            [x + w, y + h / 2],
            [x + w / 2, y + h],
            [x, y + h / 2],
          ],
          o,
        ),
      ];
    }
    case 'line':
    case 'arrow': {
      const { from, to } = mark;
      const shaft = generator.line(...from, ...to, o);
      if (mark.kind === 'line') return [shaft];
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      const wing = (turn: number) => generator.line(...to, to[0] - 16 * Math.cos(angle + turn), to[1] - 16 * Math.sin(angle + turn), o);
      return [shaft, wing(-Math.PI / 6), wing(Math.PI / 6)];
    }
    default:
      return [];
  }
}

export function ink(mark: Mark): Inked {
  const width = mark.width ?? 2;
  if (mark.kind === 'text') {
    return { mark, lines: [], solid: [], length: mark.text.length * mark.size * 0.55 };
  }
  if (mark.kind === 'pen') {
    const length = measure(mark.points);
    return { mark, lines: [{ points: mark.points, length, width, fill: false }], solid: [], length };
  }
  const drawables = shape(mark, {
    seed: mark.seed ?? 7,
    roughness: mark.roughness ?? 1,
    strokeWidth: width,
    fill: mark.fill,
    fillStyle: mark.fillStyle ?? 'hachure',
    disableMultiStroke: Boolean(mark.line && mark.line !== 'solid'),
  });
  const lines: Line[] = [];
  const solid: Point[][] = [];
  const sets = drawables.flatMap(d => d.sets);
  // Outline first and then the shading, as a person would.
  for (const set of [...sets.filter(s => s.type === 'path'), ...sets.filter(s => s.type !== 'path')]) {
    for (const points of flatten(set.ops)) {
      if (set.type === 'fillPath') solid.push(points);
      else lines.push({ points, length: measure(points), width: set.type === 'path' ? width : width / 2, fill: set.type !== 'path' });
    }
  }
  return { mark, lines, solid, length: lines.reduce((sum, l) => sum + l.length, 0) };
}

/** Draws the first `progress` of a mark (0 to 1) and returns where the pen is. */
export function paint(ctx: CanvasRenderingContext2D, inked: Inked, progress: number, font: string, minWidth = 0): Point | null {
  const { mark, lines, solid } = inked;
  if (progress <= 0) return null;
  ctx.save();
  ctx.strokeStyle = mark.color;
  ctx.fillStyle = mark.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let tip: Point | null = null;

  if (mark.kind === 'text') {
    const shown = mark.text.slice(0, Math.ceil(mark.text.length * progress));
    // This handwriting sits small in its box, so it is set larger.
    ctx.font = `${mark.size * 1.5}px ${font}`;
    ctx.fillText(shown, ...mark.at);
    tip = [mark.at[0] + ctx.measureText(shown).width, mark.at[1]];
    ctx.restore();
    return tip;
  }

  if (solid.length && mark.fill) {
    ctx.save();
    ctx.globalAlpha *= Math.max(0, (progress - 0.5) * 2);
    ctx.fillStyle = mark.fill;
    ctx.beginPath();
    for (const points of solid) points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.fill();
    ctx.restore();
  }

  if (mark.kind === 'pen') {
    const count = Math.max(1, Math.ceil(mark.points.length * progress));
    const outline = getStroke(mark.points.slice(0, count), {
      size: ((mark.width ?? 2) + 1) * 4.5,
      thinning: 0.75,
      smoothing: 0.5,
      streamline: 0.5,
    });
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
    tip = mark.points[count - 1];
    ctx.restore();
    return tip;
  }

  let left = inked.length * progress;
  for (const line of lines) {
    if (left <= 0) break;
    ctx.strokeStyle = line.fill && mark.fill ? mark.fill : mark.color;
    // Thin lines stay thinner than thick ones, however small the board gets.
    ctx.lineWidth = Math.max(minWidth * Math.min(1, line.width / 3), line.width);
    ctx.setLineDash(line.fill ? [] : DASHES[mark.line ?? 'solid']);
    ctx.beginPath();
    ctx.moveTo(...line.points[0]);
    tip = line.points[0];
    let run = Math.min(left, line.length);
    for (let i = 1; i < line.points.length && run > 0; i++) {
      const a = line.points[i - 1];
      const b = line.points[i];
      const d = distance(a, b);
      const t = d ? Math.min(1, run / d) : 1;
      tip = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ctx.lineTo(...tip);
      run -= d;
    }
    ctx.stroke();
    left -= line.length;
  }
  ctx.restore();
  return tip;
}

/** Sizes a canvas to its box and maps a `world` onto it, fitted and centred. */
export function fit(canvas: HTMLCanvasElement, world: [w: number, h: number]) {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const scale = Math.min(width / world[0], height / world[1]);
  const x = (width - world[0] * scale) / 2;
  const y = (height - world[1] * scale) / 2;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, x * dpr, y * dpr);
  return { ctx, scale, x, y, clear: () => ctx.clearRect(-x / scale, -y / scale, width / scale, height / scale) };
}
