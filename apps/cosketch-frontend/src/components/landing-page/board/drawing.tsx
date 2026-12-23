'use client';

import { useEffect, useRef } from 'react';
import { pencil } from '@/data/fonts';
import { fit, ink, paint } from './ink';
import * as sketches from './sketches';
import { HOUSE, HOUSE_CLOSE } from './house';
import { LOST, SHEET } from './sheet';

const NAMED = {
  house: HOUSE,
  'house-close': HOUSE_CLOSE,
  compiler: sketches.COMPILER,
  'compiler-tall': sketches.COMPILER_TALL,
  network: sketches.NETWORK,
  solana: sketches.SOLANA,
  sheet: SHEET,
  lost: LOST,
};

type Props = {
  name: keyof typeof NAMED;
  label?: string;
  className?: string;
  /** Draw it stroke by stroke when the page opens. */
  live?: boolean;
};

/** One of the page's drawings, on a canvas shaped to fit it. */
const Drawing = ({ name, label, className, live = false }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sketch = NAMED[name];
  const { world, marks } = sketch;
  /** How many marks go down fast, before the notes at a person's pace. */
  const quick = 'quick' in sketch ? sketch.quick : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const font = pencil.style.fontFamily;
    const inked = marks.map(ink);
    // Longer strokes take longer, but never by as much as they are longer.
    const pace = inked.map(one => 0.03 + Math.sqrt(one.length) * 0.012);
    const rush = 4.2 / pace.slice(0, quick).reduce((sum, span) => sum + span, 0);
    let end = 0;
    const steps = inked.map((one, i) => {
      const start = end;
      const span = i < quick ? pace[i] * rush : pace[i];
      end += span;
      return { one, start, span };
    });
    let frame = 0;
    let began = 0;
    let time = live && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : end;
    let ready = false;
    // What is already drawn stays on a sheet of its own, so a frame only has
    // to draw what is new.
    const sheet = document.createElement('canvas');
    let laid = 0;

    const render = () => {
      if (!ready || !canvas.offsetWidth) return;
      const view = fit(canvas, world);
      if (sheet.width !== canvas.width || sheet.height !== canvas.height) {
        sheet.width = canvas.width;
        sheet.height = canvas.height;
        laid = 0;
      }
      const pen = sheet.getContext('2d')!;
      pen.setTransform(view.ctx.getTransform());
      const thin = 1.15 / view.scale;
      for (; laid < steps.length && steps[laid].start + steps[laid].span <= time + 1e-6; laid++) paint(pen, steps[laid].one, 1, font, thin);
      view.clear();
      view.ctx.save();
      view.ctx.resetTransform();
      view.ctx.drawImage(sheet, 0, 0);
      view.ctx.restore();
      const next = steps[laid];
      if (next) paint(view.ctx, next.one, (time - next.start) / next.span, font, thin);
    };
    const tick = (now: number) => {
      began ||= now - 350;
      time = Math.min(end, Math.max(0, (now - began - 350) / 1000));
      render();
      if (time < end) frame = requestAnimationFrame(tick);
    };
    document.fonts.load(`24px ${font}`).finally(() => {
      ready = true;
      if (time < end) frame = requestAnimationFrame(tick);
      else render();
    });
    const resized = new ResizeObserver(render);
    resized.observe(canvas);
    return () => {
      ready = false;
      cancelAnimationFrame(frame);
      resized.disconnect();
    };
  }, [live, marks, quick, world]);

  return <canvas ref={canvasRef} className={className} style={{ aspectRatio: `${world[0]} / ${world[1]}` }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
};

export default Drawing;
