import { Tool } from '@/type/tool';
import { useViewportStore } from '@/stores/viewport.store';
import cuid from 'cuid';
import rough from 'roughjs';
import { RoughCanvas } from 'roughjs/bin/canvas';
import { Drawable } from 'roughjs/bin/core';
import { RoughGenerator } from 'roughjs/bin/generator';
import { SelectionManager } from './SelectionManager';
import { pencil } from '@/data/fonts';
import { inkOn, paperOn, type BoardTheme } from '@/stores/board_theme.store';
import { getExistingShapes } from '@/api/canvas';
import { Eraser } from './eraser';
import { History } from './history';
import { useToolStore } from '@/stores/tool.store';
import type { Grid } from '@/stores/grid.store';
import type { Shape, ShapeOptions } from '@repo/types';
import { CanvasMessage } from '@/hooks/useSocket';
import { getStroke } from 'perfect-freehand';

/** Spacing of the isometric grid. */
const ISO = 24;
const ISO_COLUMN = ISO * Math.cos(Math.PI / 6);

/**
 * Main drawing engine that handles shape creation, manipulation, and rendering
 * Uses rough.js for hand-drawn style rendering
 */
export class CanvasEngine {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private rc: RoughCanvas;
  private generator: RoughGenerator;
  private sendMessage: (message: CanvasMessage) => void;
  private post: (message: CanvasMessage) => void;

  // Current action state
  private action:
    | 'none'
    | 'moving'
    | 'drawing'
    | 'resizing'
    | 'rotating'
    | 'marquee-selecting' = 'none';

  private selectedTool: Tool = 'Selection';
  private existingShapes: Shape[] = [];
  private paths: [number, number][] = [];
  private pressures: number[] = [];
  private isDrawingFreehand: boolean = false;
  private textInput: HTMLInputElement | null = null;
  private isTextInputActive: boolean = false;

  // Stroke style configurations
  private strokeStyles = {
    solid: [],
    dashed: [10, 5],
    dotted: [2, 6],
  };

  // Roughness levels for hand-drawn style
  private roughnessLevels = {
    none: 0,
    normal: 1,
    high: 2,
  };

  // Stroke width options
  private strokeWidths = {
    thin: 1,
    medium: 2,
    thick: 4,
  };

  // Current drawing style settings
  private roughness: 'none' | 'normal' | 'high' = 'none';
  private strokeStyle: 'solid' | 'dashed' | 'dotted' = 'solid';
  private strokeWidth: 'thin' | 'medium' | 'thick' = 'thin';
  private fillStyle: 'hachure' | 'solid' | 'cross-hatch' = 'hachure';
  private fillColor: string = 'transparent';
  private strokeColor: string = 'white';
  private seed = 42;
  private theme: BoardTheme = 'light';
  private textFont = `46px ${pencil.style.fontFamily}`;

  private isDestroyed = false;
  private grid: Grid = 'none';
  private history = new History();

  // Corners of the polygon being drawn, and where the pointer is
  private corners: [number, number][] = [];
  private cornerAt: [number, number] | null = null;

  private roomId: string;

  private selectionManager: SelectionManager;

  // Drawing coordinates
  private x1: number = 0;
  private y1: number = 0;
  private x2: number = 0;
  private y2: number = 0;

  private eraser: Eraser | null = null;
  private isErasing: boolean = false;
  private eraserSize: number = 10;

  // Viewport state (infinite canvas)
  private zoom: number = 1;
  private panX: number = 0;
  private panY: number = 0;

  // Panning state
  private isPanning: boolean = false;
  private panLastX: number = 0;
  private panLastY: number = 0;
  private isSpaceDown: boolean = false;

  // Last eraser screen position (for redraw)
  private lastEraserScreenX: number = -1;
  private lastEraserScreenY: number = -1;

  /**
   * Initializes the drawing engine with canvas and room context
   */
  constructor(
    canvas: HTMLCanvasElement,
    roomId: string,
    sendMessage: (message: CanvasMessage) => void,
  ) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d')!;
    this.rc = rough.canvas(canvas);
    this.generator = rough.generator();
    this.roomId = roomId;
    // Everything this person changes goes out through here, so it can be undone.
    this.post = sendMessage;
    this.sendMessage = message => {
      this.history.record(message);
      sendMessage(message);
    };

    this.selectionManager = new SelectionManager(
      this.canvas,
      this.context,
      this.sendMessage,
      roomId,
    );

    this.eraser = new Eraser(this.context, this.existingShapes);

    // The board may be closed again before its shapes arrive.
    this.init().then(() => {
      if (!this.isDestroyed) this.initHandlers();
    });
    // Text already on the board has to wait for its lettering.
    document.fonts.load(this.textFont).then(() => this.clearCanvas());
  }

  /**
   * Loads existing shapes from the server
   */
  private async init() {
    const shapes: Shape[] = await getExistingShapes(this.roomId);
    this.existingShapes = Array.isArray(shapes) ? shapes : [];
    this.existingShapes.forEach(shape => this.history.see(shape));
    this.clearCanvas();
  }

  /**
   * Sets up pointer and keyboard event handlers for drawing and selection
   */
  private initHandlers() {
    this.canvas.addEventListener('pointerdown', this.pointerDownHandler);
    this.canvas.addEventListener('pointermove', this.pointerMoveHandler);
    this.canvas.addEventListener('pointerup', this.pointerUpHandler);
    this.canvas.addEventListener('pointercancel', this.pointerUpHandler);
    this.canvas.addEventListener('pointerout', this.pointerUpHandler);
    this.canvas.addEventListener('wheel', this.wheelHandler, { passive: false });

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
  }

  /**
   * Cleans up event listeners when the drawing engine is destroyed
   */
  destroy() {
    this.isDestroyed = true;
    if (this.textInput) {
      this.textInput.remove();
    }
    this.canvas.removeEventListener('pointerdown', this.pointerDownHandler);
    this.canvas.removeEventListener('pointermove', this.pointerMoveHandler);
    this.canvas.removeEventListener('pointerup', this.pointerUpHandler);
    this.canvas.removeEventListener('pointercancel', this.pointerUpHandler);
    this.canvas.removeEventListener('pointerout', this.pointerUpHandler);
    this.canvas.removeEventListener('wheel', this.wheelHandler);

    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
  }

  /**
   * Handles key down events for modifier keys
   */
  private keyDownHandler = (event: KeyboardEvent) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'z' &&
      !this.isTextInputActive
    ) {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
      return;
    }

    if (this.corners.length && event.key === 'Enter') {
      event.preventDefault();
      this.finishPolygon();
      return;
    }
    if (this.corners.length && event.key === 'Escape') {
      this.corners = [];
      this.clearCanvas();
      return;
    }

    // Space bar for panning (grab mode)
    if (event.code === 'Space' && !this.isTextInputActive && !this.isSpaceDown) {
      event.preventDefault();
      this.isSpaceDown = true;
      this.canvas.style.cursor = 'grab';
      return;
    }

    // Zoom with keyboard shortcuts
    if (!this.isTextInputActive) {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        this.zoomBy(1.1);
        return;
      }
      if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        this.zoomBy(1 / 1.1);
        return;
      }
      if ((event.key === '0') && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        this.resetViewport();
        return;
      }
    }

    // Delete key for deleting selected shape
    if ((event.key === 'Delete' || event.key === 'Backspace') && !this.isTextInputActive) {
      this.deleteSelectedShape();
    }
  };

  private keyUpHandler = (event: KeyboardEvent) => {
    if (event.code === 'Space') {
      this.isSpaceDown = false;
      this.isPanning = false;
      // Restore cursor to default; tool effect hook in canvas.tsx will re-apply tool cursor
      this.canvas.style.cursor = 'default';
    }
  };

  private wheelHandler = (event: WheelEvent) => {
    event.preventDefault();

    const rect = this.canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    if (event.ctrlKey || event.metaKey) {
      // Pinch-to-zoom or ctrl+wheel zoom
      const zoomFactor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
      this.zoomAt(mouseX, mouseY, zoomFactor);
    } else {
      // Pan with scroll wheel
      this.panX -= event.deltaX;
      this.panY -= event.deltaY;
      this.selectionManager.setZoom(this.zoom);
      this.notifyViewportChange();
      this.clearCanvas();
    }
  };

  /** Converts screen-space coordinates to world-space coordinates */
  public screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: (screenX - this.panX) / this.zoom,
      y: (screenY - this.panY) / this.zoom,
    };
  }

  /** Converts a place on the board to where it is on this screen */
  public worldToScreen(x: number, y: number): { x: number; y: number } {
    return { x: x * this.zoom + this.panX, y: y * this.zoom + this.panY };
  }

  /** Zoom toward/away from a screen-space point */
  private zoomAt(screenX: number, screenY: number, factor: number) {
    const MIN_ZOOM = 0.5;
    const MAX_ZOOM = 3;
    const newZoom = Math.min(Math.max(this.zoom * factor, MIN_ZOOM), MAX_ZOOM);
    // Keep the world point under the cursor fixed
    this.panX = screenX - (screenX - this.panX) * (newZoom / this.zoom);
    this.panY = screenY - (screenY - this.panY) * (newZoom / this.zoom);
    this.zoom = newZoom;
    this.selectionManager.setZoom(this.zoom);
    this.notifyViewportChange();
    this.clearCanvas();
  }

  /** Zoom toward/away from the center of the viewport */
  public zoomBy(factor: number) {
    this.zoomAt(this.canvas.clientWidth / 2, this.canvas.clientHeight / 2, factor);
  }

  /** Reset pan and zoom to default */
  public resetViewport() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.selectionManager.setZoom(1);
    this.notifyViewportChange();
    this.clearCanvas();
  }

  /** Matches the drawing to the size and sharpness of the screen. */
  public resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.canvas.offsetWidth * dpr);
    this.canvas.height = Math.round(this.canvas.offsetHeight * dpr);
    this.clearCanvas();
  }

  public setGrid(grid: Grid) {
    this.grid = grid;
    this.clearCanvas();
  }

  public undo() {
    this.travel(this.history.undo());
  }

  public redo() {
    this.travel(this.history.redo());
  }

  /** Puts one shape back to how it was, here and on everyone else's board. */
  private travel(step: ReturnType<History['undo']>) {
    if (!step) return;
    const index = this.existingShapes.findIndex(shape => shape.id === step.id);
    const room = this.roomId;
    this.selectionManager.setSelectedShape(null);

    if (!step.to) {
      if (index === -1) return;
      this.existingShapes.splice(index, 1);
      this.history.forget(step.id);
      this.post({ type: 'canvas:erase', room, shapeId: step.id });
    } else {
      // Changed by you, then erased by someone else: leave it erased.
      if (step.from && index === -1) return;
      const shape = structuredClone(step.to);
      if (index === -1) this.existingShapes.push(shape);
      else this.existingShapes[index] = shape;
      this.history.see(shape);
      this.post({
        type: index === -1 ? 'canvas:draw' : 'canvas:update',
        room,
        data: shape,
      });
    }
    this.clearCanvas();
  }

  /** On the isometric grid, corners land on the nearest crossing. */
  private snap(point: { x: number; y: number }) {
    const snaps = ['Rectangle', 'Diamond', 'Ellipse', 'Arrow', 'Line', 'Polygon'];
    if (this.grid !== 'iso' || !snaps.includes(this.selectedTool)) return point;
    const column = Math.round(point.x / ISO_COLUMN);
    const shift = column % 2 ? ISO / 2 : 0;
    return {
      x: column * ISO_COLUMN,
      y: Math.round((point.y - shift) / ISO) * ISO + shift,
    };
  }

  private drawIsoGrid() {
    const from = this.screenToWorld(0, 0);
    const to = this.screenToWorld(this.canvas.clientWidth, this.canvas.clientHeight);
    // Upright lines, and the two slopes, all passing through the points shapes snap to.
    this.context.strokeStyle = this.theme === 'light' ? '#eceaf6' : '#262830';
    this.context.lineWidth = 1 / this.zoom;
    this.context.beginPath();
    for (let c = Math.floor(from.x / ISO_COLUMN); c * ISO_COLUMN <= to.x; c++) {
      this.context.moveTo(c * ISO_COLUMN, from.y);
      this.context.lineTo(c * ISO_COLUMN, to.y);
    }
    const slope = ISO / 2 / ISO_COLUMN;
    for (const way of [slope, -slope]) {
      const starts = [from.y - way * from.x, to.y - way * from.x, from.y - way * to.x, to.y - way * to.x];
      for (let y = Math.floor(Math.min(...starts) / ISO) * ISO; y <= Math.max(...starts); y += ISO) {
        this.context.moveTo(from.x, y + way * from.x);
        this.context.lineTo(to.x, y + way * to.x);
      }
    }
    this.context.stroke();
  }

  /** Each press adds a corner. Pressing the first corner again closes it. */
  private addCorner(x: number, y: number) {
    const near = (point?: [number, number]) =>
      Boolean(point) &&
      Math.hypot(point![0] - x, point![1] - y) <= 10 / this.zoom;

    if (
      this.corners.length > 2 &&
      (near(this.corners[0]) || near(this.corners[this.corners.length - 1]))
    ) {
      this.finishPolygon();
      return;
    }
    if (!near(this.corners[this.corners.length - 1])) this.corners.push([x, y]);
    this.cornerAt = [x, y];
    this.clearCanvas();
  }

  private finishPolygon() {
    const corners = this.corners;
    this.corners = [];
    if (corners.length > 2) {
      const xs = corners.map(corner => corner[0]);
      const ys = corners.map(corner => corner[1]);
      const shape: Shape = {
        id: cuid(),
        type: 'Polygon',
        x1: Math.min(...xs),
        y1: Math.min(...ys),
        x2: Math.max(...xs),
        y2: Math.max(...ys),
        rotation: 0,
        paths: corners,
        options: this.getShapeOptions(),
      };
      this.existingShapes.push(shape);
      this.sendMessage({ type: 'canvas:draw', room: this.roomId, data: shape });
      useToolStore.getState().finishShape();
    }
    this.clearCanvas();
  }

  /** The open outline, with a ring on the corner that closes it. */
  private drawOpenPolygon() {
    const points = this.cornerAt ? [...this.corners, this.cornerAt] : this.corners;
    this.rc.linearPath(points, {
      ...this.convertToRoughOptions(this.getShapeOptions()),
      fill: undefined,
    });
    this.context.beginPath();
    this.context.arc(...this.corners[0], 7 / this.zoom, 0, Math.PI * 2);
    this.context.strokeStyle = '#625ee0';
    this.context.lineWidth = 1.5 / this.zoom;
    this.context.stroke();
  }

  /** White or dark board: plain ink changes with it, colours stay. */
  public setBoardTheme(theme: BoardTheme) {
    this.theme = theme;
    this.clearCanvas();
  }

  public getZoom(): number {
    return this.zoom;
  }

  private notifyViewportChange() {
    useViewportStore.getState().setZoom(this.zoom);
  }

  /**
   * Deletes selected shapes
   */
  private deleteSelectedShape() {
    const selectedShape = this.selectionManager.getSelectedShape();
    if (selectedShape) {
      // Remove the selected shape from existingShapes
      this.existingShapes = this.existingShapes.filter(
        shape => shape.id !== selectedShape.id,
      );

      this.sendMessage({
        type: 'canvas:erase',
        room: this.roomId,
        shapeId: selectedShape.id,
      });

      // Clear selection
      this.selectionManager.setSelectedShape(null);
      this.clearCanvas();
    }
  }

  /**
   * Creates a new ShapeOptions object for new shapes
   */
  private getShapeOptions(): ShapeOptions {
    return {
      roughness: this.roughness,
      strokeStyle: this.strokeStyle,
      strokeWidth: this.strokeWidth,
      fillStyle: this.fillStyle,
      fillColor: this.fillColor,
      strokeColor: this.strokeColor,
      seed: this.seed,
    };
  }

  /**
   * Converts ShapeOptions to RoughJS format
   */
  private convertToRoughOptions(options: ShapeOptions) {
    // Divide strokeWidth by zoom so strokes appear the same thickness
    // regardless of zoom level (Excalidraw-style constant visual stroke).
    return {
      roughness: this.roughnessLevels[options.roughness],
      stroke: inkOn(this.theme, options.strokeColor),
      strokeWidth: this.strokeWidths[options.strokeWidth] / this.zoom,
      fill: paperOn(this.theme, options.fillColor),
      fillStyle: options.fillStyle,
      strokeLineDash: this.strokeStyles[options.strokeStyle].map(v => v / this.zoom),
      seed: options.seed,
      // Drawn once when dashed: a second pass would fill the gaps.
      disableMultiStroke: options.strokeStyle !== 'solid',
    };
  }

  /**
   * Handles pointer down events for drawing and selection
   */
  private pointerDownHandler = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;

    // Middle mouse button or space+drag → pan
    if (event.button === 1 || this.isSpaceDown) {
      this.isPanning = true;
      this.panLastX = screenX;
      this.panLastY = screenY;
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    // A press while writing just finishes the text.
    if (this.textInput) {
      this.finishTextInput(this.textInput);
      return;
    }

    const { x: worldX, y: worldY } = this.snap(
      this.screenToWorld(screenX, screenY),
    );
    this.x1 = worldX;
    this.y1 = worldY;

    if (this.selectedTool === 'Polygon') {
      this.addCorner(worldX, worldY);
      return;
    }

    if (this.selectedTool === 'Text') {
      this.startTextInput(event.clientX, event.clientY);
      return;
    }

    if (this.selectedTool === 'Eraser') {
      this.isErasing = true;
      this.lastEraserScreenX = screenX;
      this.lastEraserScreenY = screenY;
      this.eraseAtPoint(this.x1, this.y1);
      this.clearCanvas();
      this.drawEraserCursor(screenX, screenY);
      return;
    }

    if (this.selectedTool === 'Freehand') {
      this.isDrawingFreehand = true;
      this.paths = [[this.x1, this.y1]];
      this.pressures = [event.pressure || 0.5];
      return;
    }

    if (this.selectedTool === 'Selection') {
      // Check if clicking on text shape
      const textShape = this.existingShapes.find(
        shape =>
          shape.type === 'Text' &&
          this.x1 >= shape.x1 &&
          this.x1 <= shape.x2 &&
          this.y1 >= shape.y1 &&
          this.y1 <= shape.y2,
      );

      if (textShape) {
        this.selectionManager.setSelectedShape(textShape);
        this.action = 'moving';
        this.selectionManager.beginDrag();
        return;
      }

      // Check if clicking on rotation handle of the currently selected shape
      if (
        this.selectionManager.getSelectedShape() &&
        this.selectionManager.isNearRotationHandle(this.x1, this.y1)
      ) {
        this.action = 'rotating';
        this.selectionManager.beginRotation();
        return;
      }

      // Check if clicking on resize handle of the currently selected shape
      const handle =
        this.selectionManager.getSelectedShape() &&
        this.selectionManager.getResizeHandleAtPoint(this.x1, this.y1);

      if (handle) {
        this.action = 'resizing';
        this.selectionManager.beginResize(handle);
      } else {
        // Check if clicking on existing shape
        const shape = this.selectionManager.getShapeAtPoint(
          this.x1,
          this.y1,
          this.existingShapes,
        );

        // Get currently selected shape
        const currentlySelected = this.selectionManager.getSelectedShape();

        if (shape) {
          // Only set as selected if it's a different shape than currently selected
          if (!currentlySelected || currentlySelected.id !== shape.id) {
            this.selectionManager.setSelectedShape(shape);
          }

          this.action = 'moving';
          this.selectionManager.beginDrag();
        } else {
          // If not clicking on any shape, start marquee selection and clear current selection
          this.action = 'marquee-selecting';
          this.selectionManager.beginMarqueeSelection(this.x1, this.y1);

          // Clear selection if clicking on empty space
          if (currentlySelected) {
            this.selectionManager.setSelectedShape(null);
          }
        }
      }
    } else {
      // Begin drawing new shape
      this.action = 'drawing';
    }
  };

  /**
   * Handles pointer move events for drawing, moving, and resizing
   */
  private pointerMoveHandler = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;

    // Handle panning
    if (this.isPanning) {
      this.panX += screenX - this.panLastX;
      this.panY += screenY - this.panLastY;
      this.panLastX = screenX;
      this.panLastY = screenY;
      this.notifyViewportChange();
      this.clearCanvas();
      return;
    }

    const { x: worldX, y: worldY } = this.snap(
      this.screenToWorld(screenX, screenY),
    );

    if (this.selectedTool === 'Polygon') {
      if (this.corners.length) {
        this.cornerAt = [worldX, worldY];
        this.clearCanvas();
      }
      return;
    }

    // Only handle eraser if the pointer is actually over the canvas
    if (this.selectedTool === 'Eraser') {
      const isOverCanvas =
        screenX >= 0 &&
        screenX <= this.canvas.clientWidth &&
        screenY >= 0 &&
        screenY <= this.canvas.clientHeight;

      if (isOverCanvas) {
        if (this.isErasing) {
          this.eraseAtPoint(worldX, worldY);
        }
        this.lastEraserScreenX = screenX;
        this.lastEraserScreenY = screenY;
        this.clearCanvas();
        this.drawEraserCursor(screenX, screenY);
      } else {
        this.lastEraserScreenX = -1;
        this.clearCanvas();
      }
      return;
    }

    if (this.selectedTool === 'Freehand' && this.isDrawingFreehand) {
      this.paths.push([worldX, worldY]);
      this.pressures.push(event.pressure || 0.5);
      this.clearCanvas();
      this.drawFreehandPath();
      return;
    }

    // Update cursor style based on what's under the cursor
    if (!this.isSpaceDown) {
      this.selectionManager.updateCursor(worldX, worldY);
    }

    if (this.action === 'drawing') {
      this.x2 = worldX;
      this.y2 = worldY;
      this.clearCanvas();
      this.previewShape();
    } else if (
      this.action === 'moving' &&
      this.selectionManager.getSelectedShape()
    ) {
      const deltaX = worldX - this.x1;
      const deltaY = worldY - this.y1;
      this.selectionManager.updateDrag(deltaX, deltaY);
      this.x1 = worldX;
      this.y1 = worldY;
      this.clearCanvas();
    } else if (this.action === 'resizing') {
      const deltaX = worldX - this.x1;
      const deltaY = worldY - this.y1;
      this.selectionManager.updateResize(deltaX, deltaY);
      this.x1 = worldX;
      this.y1 = worldY;
      this.clearCanvas();
    } else if (this.action === 'rotating') {
      this.selectionManager.updateRotation(worldX, worldY);
      this.clearCanvas();
    } else if (this.action === 'marquee-selecting') {
      this.selectionManager.updateMarqueeSelection(worldX, worldY);
      this.clearCanvas();
    }
  };

  /**
   * Handles pointer up events to finalize drawing, moving, or resizing
   */
  private pointerUpHandler = (event: PointerEvent) => {
    // End panning
    if (this.isPanning) {
      this.isPanning = false;
      this.canvas.style.cursor = this.isSpaceDown ? 'grab' : 'default';
      return;
    }

    if (this.selectedTool === 'Eraser') {
      this.isErasing = false;
      this.lastEraserScreenX = -1;
      this.clearCanvas();
      return;
    }

    if (this.selectedTool === 'Freehand' && this.isDrawingFreehand) {
      this.isDrawingFreehand = false;
      if (this.paths.length > 1) {
        const newShape: Shape = {
          id: cuid(),
          type: 'Freehand',
          x1: this.paths[0][0],
          y1: this.paths[0][1],
          x2: this.paths[this.paths.length - 1][0],
          y2: this.paths[this.paths.length - 1][1],
          paths: this.paths,
          pressures: this.pressures,
          options: this.getShapeOptions(),
        };

        this.existingShapes.push(newShape);
        this.sendMessage({
          type: 'canvas:draw',
          room: this.roomId,
          data: newShape,
        });
      }
      this.paths = [];
      this.pressures = [];
      this.clearCanvas();
      return;
    }

    if (this.action === 'drawing') {
      const rect = this.canvas.getBoundingClientRect();
      const screenX = event.clientX - rect.left;
      const screenY = event.clientY - rect.top;
      const { x: worldX, y: worldY } = this.snap(
        this.screenToWorld(screenX, screenY),
      );
      this.x2 = worldX;
      this.y2 = worldY;
      this.drawShape();
    } else if (this.action === 'moving') {
      this.selectionManager.getSelectedShape();
      this.selectionManager.endDrag();
    } else if (this.action === 'resizing') {
      this.selectionManager.getSelectedShape();
      this.selectionManager.endResize();
    } else if (this.action === 'rotating') {
      this.selectionManager.getSelectedShape();
      this.selectionManager.endRotation();
    } else if (this.action === 'marquee-selecting') {
      this.selectionManager.completeMarqueeSelection(this.existingShapes);
    }

    this.action = 'none';
    this.clearCanvas();
  };

  /**
   * Shows a preview of the shape while drawing
   */
  private previewShape() {
    const shapeOptions = this.getShapeOptions();
    const roughOptions = this.convertToRoughOptions(shapeOptions);
    const drawable = this.generateDrawableFromShapeData(
      {
        id: 'preview',
        type: this.selectedTool,
        x1: this.x1,
        y1: this.y1,
        x2: this.x2,
        y2: this.y2,
        options: shapeOptions,
      },
      roughOptions,
    );

    // Apply viewport transform for preview rendering in world space
    this.context.save();
    this.context.translate(this.panX, this.panY);
    this.context.scale(this.zoom, this.zoom);

    if (Array.isArray(drawable)) {
      drawable.forEach(d => this.rc.draw(d));
    } else if (drawable) {
      this.rc.draw(drawable);
    }

    this.context.restore();
  }

  /**
   * Creates and adds a new shape to the canvas
   */
  private drawShape() {
    if (
      ['Rectangle', 'Diamond', 'Ellipse', 'Arrow', 'Line'].includes(
        this.selectedTool,
      )
    ) {
      if (!(this.x1 === this.x2 && this.y1 === this.y2)) {
        const newShape: Shape = {
          id: cuid(),
          type: this.selectedTool as Tool,
          x1: this.x1,
          y1: this.y1,
          x2: this.x2,
          y2: this.y2,
          rotation: 0, // Default rotation
          options: this.getShapeOptions(),
        };

        this.existingShapes.push(newShape);

        this.sendMessage({
          type: 'canvas:draw',
          room: this.roomId,
          data: newShape,
        });

        useToolStore.getState().finishShape();
        this.clearCanvas();
      }
    }
  }

  /**
   * Redraws all shapes on the canvas
   */
  private drawAllShapes() {
    this.existingShapes.forEach(shape => {
      if (shape.type === 'Freehand' && shape.paths) {
        this.context.save();
        this.context.fillStyle = inkOn(this.theme, shape.options.strokeColor);
        this.context.beginPath();

        const stroke = getStroke(shape.paths, {
          size:
            ((this.strokeWidths[shape.options.strokeWidth] + 1) *
            3 *
            (shape.pressures
              ? 1 +
                shape.pressures.reduce((a, b) => a + b, 0) /
                  shape.pressures.length
              : 1)) / this.zoom,
          thinning:
            0.5 +
            (shape.pressures
              ? (shape.pressures.reduce((a, b) => a + b, 0) /
                  shape.pressures.length) *
                0.5
              : 0),
          smoothing: 0.5,
          streamline: 0.5,
          simulatePressure: true,
          easing: t => t,
          start: {
            taper: 0,
            cap: true,
            easing: t => t,
          },
          end: {
            taper: 0,
            cap: true,
            easing: t => t,
          },
        });

        for (let i = 0; i < stroke.length; i++) {
          const [x, y] = stroke[i];
          if (i === 0) {
            this.context.moveTo(x, y);
          } else {
            this.context.lineTo(x, y);
          }
        }

        this.context.closePath();
        this.context.fill();
        this.context.restore();
      } else if (shape.type === 'Text' && shape.text) {
        this.context.save();
        this.context.font = this.textFont;
        this.context.fillStyle = inkOn(this.theme, shape.options.strokeColor);
        this.context.textBaseline = 'top';
        this.context.textAlign = 'left';

        this.context.fillText(shape.text, shape.x1, shape.y1);

        this.context.restore();
      } else {
        // Generate drawable from shape data using the shape's own options
        const roughOptions = this.convertToRoughOptions(shape.options);
        const drawable = this.generateDrawableFromShapeData(
          shape,
          roughOptions,
        );

        // Apply rotation if needed
        if (shape.rotation) {
          this.context.save();
          const centerX = (shape.x1 + shape.x2) / 2;
          const centerY = (shape.y1 + shape.y2) / 2;
          this.context.translate(centerX, centerY);
          this.context.rotate((shape.rotation * Math.PI) / 180);
          this.context.translate(-centerX, -centerY);
        }

        // Draw the shape
        if (Array.isArray(drawable)) {
          drawable.forEach(d => this.rc.draw(d));
        } else if (drawable) {
          this.rc.draw(drawable);
        }

        if (shape.rotation) {
          this.context.restore();
        }
      }
    });
  }

  /**
   * Generates a drawable from shape data
   */
  private generateDrawableFromShapeData(
    shape: Shape,
    options: {
      roughness: number;
      stroke: string;
      strokeWidth: number;
      fill: string;
      fillStyle: 'solid' | 'hachure' | 'cross-hatch';
      strokeLineDash: number[] | never[];
      seed: number;
    },
  ): Drawable | Drawable[] {
    switch (shape.type) {
      case 'Rectangle':
        return this.generator.rectangle(
          Math.min(shape.x1, shape.x2),
          Math.min(shape.y1, shape.y2),
          Math.abs(shape.x2 - shape.x1),
          Math.abs(shape.y2 - shape.y1),
          options,
        );
      case 'Diamond': {
        const centerX = (shape.x1 + shape.x2) / 2;
        const centerY = (shape.y1 + shape.y2) / 2;
        const width = Math.abs(shape.x2 - shape.x1);
        const height = Math.abs(shape.y2 - shape.y1);
        const points: [number, number][] = [
          [centerX, centerY - height / 2],
          [centerX + width / 2, centerY],
          [centerX, centerY + height / 2],
          [centerX - width / 2, centerY],
        ];
        return this.generator.polygon(points, options);
      }
      case 'Polygon':
        return this.generator.polygon(shape.paths ?? [], options);
      case 'Ellipse': {
        const centerX = (shape.x1 + shape.x2) / 2;
        const centerY = (shape.y1 + shape.y2) / 2;
        return this.generator.ellipse(
          centerX,
          centerY,
          Math.abs(shape.x2 - shape.x1),
          Math.abs(shape.y2 - shape.y1),
          options,
        );
      }
      case 'Line':
        return this.generator.line(
          shape.x1,
          shape.y1,
          shape.x2,
          shape.y2,
          options,
        );
      case 'Arrow': {
        const angle = Math.atan2(shape.y2 - shape.y1, shape.x2 - shape.x1);
        const arrowSize = 16;
        const arrowLeftX = shape.x2 - arrowSize * Math.cos(angle - Math.PI / 6);
        const arrowLeftY = shape.y2 - arrowSize * Math.sin(angle - Math.PI / 6);
        const arrowRightX =
          shape.x2 - arrowSize * Math.cos(angle + Math.PI / 6);
        const arrowRightY =
          shape.y2 - arrowSize * Math.sin(angle + Math.PI / 6);

        return [
          this.generator.line(shape.x1, shape.y1, shape.x2, shape.y2, options),
          this.generator.line(
            shape.x2,
            shape.y2,
            arrowLeftX,
            arrowLeftY,
            options,
          ),
          this.generator.line(
            shape.x2,
            shape.y2,
            arrowRightX,
            arrowRightY,
            options,
          ),
        ];
      }
      default:
        return this.generator.rectangle(0, 0, 0, 0, options); // Fallback
    }
  }

  /**
   * Clears the canvas and redraws all shapes and selection outlines
   */
  public clearCanvas() {
    if (this.isDestroyed) return;
    const dpr = window.devicePixelRatio || 1;
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.save();

    // Apply viewport transform: translate then scale
    this.context.translate(this.panX, this.panY);
    this.context.scale(this.zoom, this.zoom);

    if (this.grid === 'iso') this.drawIsoGrid();
    this.drawAllShapes();
    if (this.corners.length) this.drawOpenPolygon();

    // Draw selection outline for selected shape
    const selectedShape = this.selectionManager.getSelectedShape();
    if (selectedShape) {
      this.selectionManager.drawSelectionOutline(selectedShape);
    }

    // Draw marquee selection if active
    this.selectionManager.drawMarqueeSelection();

    this.context.restore();

    // Draw eraser cursor in screen space (outside viewport transform)
    if (this.selectedTool === 'Eraser' && this.lastEraserScreenX >= 0) {
      this.drawEraserCursor(this.lastEraserScreenX, this.lastEraserScreenY);
    }
  }

  /**
   * Sets the current drawing tool
   */
  public setSelectedTool(tool: Tool) {
    this.selectedTool = tool;
    this.corners = [];

    // When switching to Selection tool, maintain current selection
    // When switching to other tools, clear selection
    if (tool !== 'Selection') {
      this.selectionManager.setSelectedShape(null);
      this.clearCanvas();
    }
  }

  public getSelectedTool() {
    return this.selectedTool;
  }

  /**
   * Sets the stroke style (solid, dashed, dotted)
   */
  public setStrokeStyle(style: 'solid' | 'dashed' | 'dotted') {
    this.strokeStyle = style;
    this.updateSelectedShapeStyle();
  }

  /**
   * Sets the stroke width (thin, medium, thick)
   */
  public setStrokeWidth(width: 'thin' | 'medium' | 'thick') {
    this.strokeWidth = width;
    this.updateSelectedShapeStyle();
  }

  /**
   * Sets the roughness level (none, normal, high)
   */
  public setRoughness(level: 'none' | 'normal' | 'high') {
    this.roughness = level;
    this.updateSelectedShapeStyle();
  }

  /**
   * Sets the fill style (hachure, solid, cross-hatch)
   */
  public setFillStyle(style: 'hachure' | 'solid' | 'cross-hatch') {
    this.fillStyle = style;
    this.updateSelectedShapeStyle();
  }

  /**
   * Sets the stroke color
   */
  public setStrokeColor(color: string) {
    this.strokeColor = color;
    this.updateSelectedShapeStyle();
  }

  /**
   * Sets the fill color
   */
  public setFillColor(color: string) {
    this.fillColor = color;
    this.updateSelectedShapeStyle();
  }

  /**
   * Gets all shapes on the canvas
   */
  public getAllShapes() {
    return this.existingShapes;
  }

  /**
   * Gets the currently selected shape
   */
  public getSelectedShape(): Shape | null {
    return this.selectionManager.getSelectedShape();
  }

  /**
   * Updates the style of the currently selected shape
   */
  private updateSelectedShapeStyle() {
    const selectedShape = this.selectionManager.getSelectedShape();
    if (!selectedShape) return;

    // Check if any style property has actually changed
    const hasStyleChanged =
      selectedShape.options.roughness !== this.roughness ||
      selectedShape.options.strokeStyle !== this.strokeStyle ||
      selectedShape.options.strokeWidth !== this.strokeWidth ||
      selectedShape.options.fillStyle !== this.fillStyle ||
      selectedShape.options.fillColor !== this.fillColor ||
      selectedShape.options.strokeColor !== this.strokeColor;

    // Only update and send message if something changed
    if (hasStyleChanged) {
      // Update the options object with current style settings
      selectedShape.options = {
        ...selectedShape.options,
        roughness: this.roughness,
        strokeStyle: this.strokeStyle,
        strokeWidth: this.strokeWidth,
        fillStyle: this.fillStyle,
        fillColor: this.fillColor,
        strokeColor: this.strokeColor,
      };

      this.sendMessage({
        type: 'canvas:update',
        room: this.roomId,
        data: selectedShape,
      });

      this.clearCanvas();
    }
  }

  /**
   * Selects all shapes on the canvas
   */
  public selectAll() {
    if (this.existingShapes.length > 0) {
      // Just select the top-most shape (last in the array)
      const topShape = this.existingShapes[this.existingShapes.length - 1];
      this.selectionManager.setSelectedShape(topShape);
      this.clearCanvas();
    }
  }

  /**
   * Erases shapes at the specified point
   */
  private eraseAtPoint(x: number, y: number): void {
    if (!this.eraser) return;

    // Make sure eraser has the latest shapes
    this.eraser = new Eraser(this.context, this.existingShapes);
    this.eraser.setEraserSize(this.eraserSize);

    // Check each shape to see if it intersects with the eraser
    const shapesToErase: Shape[] = [];
    const remainingShapes: Shape[] = [];

    this.existingShapes.forEach(shape => {
      if (shape.type === 'Freehand' && shape.paths) {
        // For freehand shapes, check if any point is within eraser radius
        const isErased = shape.paths.some(point => {
          const distance = Math.sqrt(
            Math.pow(point[0] - x, 2) + Math.pow(point[1] - y, 2),
          );
          return distance <= this.eraserSize / 2;
        });

        if (isErased) {
          shapesToErase.push(shape);
        } else {
          remainingShapes.push(shape);
        }
      } else if (shape.type === 'Text') {
        // Check if the eraser point is within the text bounds
        const isWithinText =
          x >= shape.x1 && x <= shape.x2 && y >= shape.y1 && y <= shape.y2;

        if (isWithinText) {
          shapesToErase.push(shape);
        } else {
          remainingShapes.push(shape);
        }
      } else {
        // For other shapes, use the existing eraser logic
        const currentEraser = this.eraser;
        if (currentEraser) {
          const erasedShapes = currentEraser.erase(x, y);
          const isErased = !erasedShapes.some(erased => erased.id === shape.id);

          if (isErased) {
            shapesToErase.push(shape);
          } else {
            remainingShapes.push(shape);
          }
        }
      }
    });

    // Send erase messages for each erased shape
    shapesToErase.forEach(shape => {
      this.sendMessage({
        type: 'canvas:erase',
        room: this.roomId,
        shapeId: shape.id,
      });
    });

    // Update existing shapes
    this.existingShapes = remainingShapes;

    // Redraw canvas
    this.clearCanvas();
  }

  /**
   * Draws the eraser cursor
   */
  private drawEraserCursor(x: number, y: number): void {
    this.context.save();
    this.context.strokeStyle = inkOn(this.theme, 'white');
    this.context.lineWidth = 1;
    // this.context.setLineDash([3, 3]); // Make the cursor more visible
    this.context.beginPath();
    this.context.arc(x, y, this.eraserSize / 2, 0, Math.PI * 2);
    this.context.stroke();
    this.context.restore();
  }

  /**
   * Sets the eraser size
   */
  public setEraserSize(size: number): void {
    this.eraserSize = size;
    if (this.eraser) {
      this.eraser.setEraserSize(size);
    }
  }

  // handle OnMessageEvent of WebSocket
  public onDrawMessage(data: Shape) {
    this.history.see(data);
    this.existingShapes.push(data);
    this.clearCanvas();
  }

  public OnUpdateMessage(data: Shape): void {
    const index = this.existingShapes.findIndex(shape => shape.id === data.id);
    if (index !== -1) {
      this.existingShapes[index] = { ...this.existingShapes[index], ...data };
      this.history.see(this.existingShapes[index]);
      this.clearCanvas();
    }
  }

  public onEraseMessage(shapeId: string): void {
    const index = this.existingShapes.findIndex(shape => shape.id === shapeId);
    this.history.forget(shapeId);
    if (index !== -1) {
      this.existingShapes.splice(index, 1);
      this.clearCanvas();
    }
  }

  public OnClearMessage() {
    this.existingShapes = [];
    this.history.reset();
    this.selectionManager.setSelectedShape(null);
    this.clearCanvas();
  }

  private drawFreehandPath() {
    if (this.paths.length < 2) return;

    const avgPressure =
      this.pressures.reduce((a, b) => a + b, 0) / this.pressures.length;

    const stroke = getStroke(this.paths, {
      size: (this.strokeWidths[this.strokeWidth] + 1) * 3 * (1 + avgPressure) / this.zoom,
      thinning: 0.5 + avgPressure * 0.5,
      smoothing: 0.5,
      streamline: 0.5,
      simulatePressure: true,
      easing: t => t,
      start: { taper: 0, cap: true, easing: t => t },
      end: { taper: 0, cap: true, easing: t => t },
    });

    this.context.save();
    // Apply viewport transform so in-progress freehand renders in world space
    this.context.translate(this.panX, this.panY);
    this.context.scale(this.zoom, this.zoom);
    this.context.fillStyle = inkOn(this.theme, this.strokeColor);
    this.context.beginPath();

    for (let i = 0; i < stroke.length; i++) {
      const [x, y] = stroke[i];
      if (i === 0) {
        this.context.moveTo(x, y);
      } else {
        this.context.lineTo(x, y);
      }
    }

    this.context.closePath();
    this.context.fill();
    this.context.restore();
  }

  public cleanCanvas() {
    this.OnClearMessage();
  }

  private cleanupTextInput() {
    if (!this.textInput) return;

    // Store the reference to the text input
    const textInput = this.textInput;

    // Reset the state variables first
    this.textInput = null;
    this.isTextInputActive = false;

    // Then try to remove the element if it still exists
    try {
      if (textInput.parentNode) {
        textInput.remove();
      }
    } catch (error) {
      console.warn('Error during text input cleanup:', error);
    }
  }

  private startTextInput(x: number, y: number) {
    // First, ensure any existing text input is properly cleaned up
    this.cleanupTextInput();

    // Create new text input
    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.style.position = 'absolute';
    textInput.style.left = `${x}px`;
    textInput.style.top = `${y}px`;
    textInput.style.fontFamily = pencil.style.fontFamily;
    textInput.style.fontSize = `${46 * this.zoom}px`;
    textInput.style.background = 'transparent';
    textInput.style.border = 'none';
    textInput.style.outline = 'none';
    textInput.style.color = inkOn(this.theme, this.strokeColor);
    textInput.style.padding = '4px 4px';
    textInput.style.margin = '0';
    textInput.style.width = 'auto';
    textInput.style.minWidth = '50px';
    textInput.style.zIndex = '1000';
    textInput.style.cursor = 'text';
    textInput.style.borderRadius = '4px';
    textInput.style.transition = 'background-color 0.2s';

    // Add to canvas container first
    const canvasContainer = this.canvas.parentElement;
    if (!canvasContainer) return;

    canvasContainer.appendChild(textInput);
    this.textInput = textInput;
    this.isTextInputActive = true;

    // Add event listeners after the element is in the DOM
    const handleBlur = () => {
      if (textInput === this.textInput) {
        this.finishTextInput(textInput);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (textInput === this.textInput) {
          this.finishTextInput(textInput);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.cleanupTextInput();
        this.clearCanvas();
      }
    };

    textInput.addEventListener('blur', handleBlur);
    textInput.addEventListener('keydown', handleKeyDown);

    // Focus after a small delay
    setTimeout(() => {
      if (textInput === this.textInput && textInput.parentNode) {
        textInput.focus();
      }
    }, 0);
  }

  private finishTextInput(textInput: HTMLInputElement) {
    // Only proceed if this is still the current text input
    if (textInput !== this.textInput) return;

    const text = textInput.value.trim();
    if (text) {
      const rect = textInput.getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();

      // Convert screen position to world coords
      const screenX = rect.left - canvasRect.left;
      const screenY = rect.top - canvasRect.top;
      const { x: worldX, y: worldY } = this.screenToWorld(screenX, screenY);

      this.context.save();
      this.context.font = this.textFont;
      const textWidth = this.context.measureText(text).width;
      this.context.restore();

      const textHeight = 40;

      const newShape: Shape = {
        id: cuid(),
        type: 'Text',
        x1: worldX,
        y1: worldY,
        x2: worldX + textWidth,
        y2: worldY + textHeight,
        text: text,
        options: this.getShapeOptions(),
      };

      this.existingShapes.push(newShape);
      this.sendMessage({
        type: 'canvas:draw',
        room: this.roomId,
        data: newShape,
      });
    }

    this.cleanupTextInput();
    useToolStore.getState().finishShape();
    this.clearCanvas();
  }
}
