import type { Shape } from '@repo/types';
import type { CanvasMessage } from '@/hooks/useSocket';

type Step = { id: string; before?: Shape; after?: Shape };

const LIMIT = 200;

/**
 * Remembers what this person changed, one shape at a time, by reading the
 * messages the engine sends. Other people's changes are never undone.
 */
export class History {
  private known = new Map<string, Shape>();
  private done: Step[] = [];
  private undone: Step[] = [];

  /** The shape as everyone last saw it. */
  public see(shape: Shape) {
    this.known.set(shape.id, structuredClone(shape));
  }

  public forget(id: string) {
    this.known.delete(id);
  }

  public reset() {
    this.known.clear();
    this.done = [];
    this.undone = [];
  }

  public record(message: CanvasMessage) {
    let step: Step | null = null;
    if (message.type === 'canvas:erase' && message.shapeId) {
      step = { id: message.shapeId, before: this.known.get(message.shapeId) };
      this.forget(message.shapeId);
    } else if (
      (message.type === 'canvas:draw' || message.type === 'canvas:update') &&
      message.data
    ) {
      const before = this.known.get(message.data.id);
      this.see(message.data);
      const after = this.known.get(message.data.id);
      if (JSON.stringify(before) === JSON.stringify(after)) return;
      step = { id: message.data.id, before, after };
    }
    if (!step) return;
    this.done = [...this.done, step].slice(-LIMIT);
    this.undone = [];
  }

  public undo() {
    const step = this.done.pop();
    if (!step) return null;
    this.undone.push(step);
    return { id: step.id, from: step.after, to: step.before };
  }

  public redo() {
    const step = this.undone.pop();
    if (!step) return null;
    this.done.push(step);
    return { id: step.id, from: step.before, to: step.after };
  }
}
