import { useEffect, type RefObject } from 'react';
import type { CanvasEngine } from '@/canvas_engine/CanvasEngine';
import { usePresenceStore } from '@/stores/presence.store';
import type { CanvasMessage } from './useSocket';

/** Milliseconds between two moves. The other side fills in the path between them. */
const EVERY = 40;

/** Tells everyone else on the board where this person is pointing. */
const useSendCursor = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  engine: CanvasEngine | null,
  roomId: string,
  sendMessage: (message: CanvasMessage) => void,
) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !engine) return;

    let at: { x: number; y: number } | null = null;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const send = () => {
      timer = undefined;
      // Nobody to tell when you are on the board alone.
      if (!at || usePresenceStore.getState().people.length < 2) return;
      last = performance.now();
      const { x, y } = engine.screenToWorld(at.x, at.y);
      sendMessage({ type: 'cursor:move', room: roomId, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    };

    const move = (event: PointerEvent | WheelEvent) => {
      const box = canvas.getBoundingClientRect();
      at = { x: event.clientX - box.left, y: event.clientY - box.top };
      // The last move always goes out, so a cursor stops where the person stopped.
      timer ??= setTimeout(send, Math.max(0, EVERY - (performance.now() - last)));
    };

    const leave = () => {
      clearTimeout(timer);
      timer = undefined;
      if (at && usePresenceStore.getState().people.length > 1) sendMessage({ type: 'cursor:leave', room: roomId });
      at = null;
    };

    const hidden = () => {
      if (document.hidden) leave();
    };

    canvas.addEventListener('pointerdown', move);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('wheel', move, { passive: true });
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      clearTimeout(timer);
      canvas.removeEventListener('pointerdown', move);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('wheel', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', leave);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [canvasRef, engine, roomId, sendMessage]);
};

export default useSendCursor;
