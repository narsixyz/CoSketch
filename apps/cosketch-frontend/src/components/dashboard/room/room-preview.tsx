'use client';

import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Shape } from '@repo/types';
import { getExistingShapes } from '@/api/canvas';
import { fit, ink, paint, type Mark, type Style } from '@/components/landing-page/board/ink';
import { pencil } from '@/data/fonts';
import { inkOn } from '@/stores/board_theme.store';

const WIDTH = { thin: 1, medium: 2, thick: 4 } as const;
const ROUGH = { none: 0, normal: 1, high: 2 } as const;
/** Text on the canvas is 46px; `paint` sets it at one and a half times its size. */
const TEXT = 46 / 1.5;

function toMark({ type, x1, y1, x2, y2, paths, text, options }: Shape): Mark | null {
  const style: Style = {
    color: inkOn('light', options.strokeColor),
    width: WIDTH[options.strokeWidth],
    roughness: ROUGH[options.roughness],
    line: options.strokeStyle,
    fill: options.fillColor === 'transparent' ? undefined : options.fillColor,
    fillStyle: options.fillStyle,
    seed: options.seed,
  };
  switch (type) {
    case 'Rectangle':
    case 'Ellipse':
    case 'Diamond': {
      const kind = ({ Rectangle: 'rect', Ellipse: 'ellipse', Diamond: 'diamond' } as const)[type];
      return { ...style, kind, box: [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)] };
    }
    case 'Line':
    case 'Arrow':
      return { ...style, kind: type === 'Line' ? 'line' : 'arrow', from: [x1, y1], to: [x2, y2] };
    case 'Freehand':
    case 'Polygon':
      return paths?.length ? { ...style, kind: type === 'Polygon' ? 'polygon' : 'pen', points: paths } : null;
    case 'Text':
      return text ? { ...style, kind: 'text', at: [x1, y1 + 34], text, size: TEXT } : null;
    default:
      return null;
  }
}

/** The corners of everything drawn, so the preview can frame it. */
function corners(mark: Mark): [number, number][] {
  if ('box' in mark) return [[mark.box[0], mark.box[1]], [mark.box[0] + mark.box[2], mark.box[1] + mark.box[3]]];
  if ('from' in mark) return [mark.from, mark.to];
  if ('points' in mark) return mark.points;
  return [[mark.at[0], mark.at[1] - 34], [mark.at[0] + mark.text.length * 18, mark.at[1] + 14]];
}

/** What is really on the board, drawn small. */
const RoomPreview = ({ roomId }: { roomId: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { data: shapes } = useQuery<Shape[]>({ queryKey: ['shapes', roomId], queryFn: () => getExistingShapes(roomId), retry: 1 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const marks = (shapes ?? []).map(toMark).filter(mark => mark !== null);
    if (!canvas || !marks.length) return;
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of marks.flatMap(corners)) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    // Framed with a margin, and never blown up past life size.
    const world: [number, number] = [Math.max(right - left + 80, 480), Math.max(bottom - top + 80, 300)];
    const inked = marks.map(ink);
    const font = pencil.style.fontFamily;
    let live = true;
    const render = () => {
      if (!live || !canvas.offsetWidth) return;
      const { ctx, scale, clear } = fit(canvas, world);
      clear();
      ctx.translate(world[0] / 2 - (left + right) / 2, world[1] / 2 - (top + bottom) / 2);
      for (const one of inked) paint(ctx, one, 1, font, 1.2 / scale);
    };
    document.fonts.load(`24px ${font}`).finally(render);
    const resized = new ResizeObserver(render);
    resized.observe(canvas);
    return () => {
      live = false;
      resized.disconnect();
    };
  }, [shapes]);

  return shapes?.length === 0 ? <span>nothing drawn yet</span> : <canvas ref={canvasRef} aria-hidden='true' />;
};

export default RoomPreview;
