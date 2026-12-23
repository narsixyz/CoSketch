'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import CanvasZoom from './footer/canvas-zoom';
import CanvasHeader from './header/canvas-header';
import { CanvasEngine } from '@/canvas_engine/CanvasEngine';
import Sidebar from './sidebar/sidebar';
import MobileToolbar from './toolbar/mobile-toolbar';
import { useCanvasEngineStore } from '@/stores/canvas.store';
import { useIsShapeSelectedStore } from '@/stores/shape_selected.store';
import { useCanvasStyleStore } from '@/stores/canvas_style.store';
import { useBoardThemeStore } from '@/stores/board_theme.store';
import { useGridStore } from '@/stores/grid.store';
import { useToolStore } from '@/stores/tool.store';
import { IncomingMessage } from '@repo/types';
import toast from 'react-hot-toast';
import { UserPlus, UserMinus } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import useSendCursor from '@/hooks/useSendCursor';
import { usePresenceStore } from '@/stores/presence.store';
import LiveCursors, { type Cursors } from './live-cursors';

interface CanvasProps {
  roomId: string;
}

const cursorStyles = {
  Eraser: 'none',
  Freehand: 'crosshair',
  Text: 'text',
  Selection: 'pointer',
  Rectangle: 'crosshair',
  Diamond: 'crosshair',
  Ellipse: 'crosshair',
  Arrow: 'default',
  Line: 'crosshair',
  Polygon: 'crosshair',
  default: 'crosshair',
};

const Canvas: React.FC<CanvasProps> = ({ roomId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { canvasEngine, setCanvasEngine } = useCanvasEngineStore();
  const cursors = useRef<Cursors>(new Map());
  const token = localStorage.getItem('token')?.split(' ')[1];

  // Canvas style properties - moved before conditional checks
  const {
    strokeColor,
    backgroundColor,
    strokeWidth,
    strokeStyle,
    roughness,
    fillStyle,
  } = useCanvasStyleStore();

  const selectedTool = useToolStore(s => s.selectedTool);
  const grid = useGridStore(s => s.grid);
  const theme = useBoardThemeStore(s => s.theme);

  /** Handles the messages about people. Returns false for the ones about the drawing. */
  const handlePresence = (message: IncomingMessage) => {
    const { people, sync, join, leave } = usePresenceStore.getState();
    const isHere = (userId: string) =>
      usePresenceStore.getState().people.some(person => person.userId === userId);

    switch (message.type) {
      case 'presence:sync':
        cursors.current.clear();
        sync(message.self, message.people);
        return true;

      case 'user:connected': {
        const { person } = message;
        // A second tab is not a second person. One notice at a time, however many arrive.
        if (person && !isHere(person.userId)) {
          toast(`${person.name} joined the board`, { id: 'people', icon: <UserPlus size={18} /> });
        }
        if (person) join(person);
        return true;
      }

      case 'user:disconnected': {
        const person = people.find(({ id }) => id === message.id);
        if (!person) return true;
        cursors.current.delete(person.id);
        leave(person.id);
        if (!isHere(person.userId)) {
          toast(`${person.name} left the board`, { id: 'people', icon: <UserMinus size={18} /> });
        }
        return true;
      }

      case 'cursor:move': {
        const { id, x, y } = message;
        const cursor = cursors.current.get(id);
        if (cursor) Object.assign(cursor, { x, y });
        else cursors.current.set(id, { x, y, shownX: x, shownY: y });
        return true;
      }

      case 'cursor:leave':
        cursors.current.delete(message.id);
        return true;

      default:
        return false;
    }
  };

  const clearPresence = useCallback(() => {
    cursors.current.clear();
    usePresenceStore.getState().clear();
  }, []);

  const handleOnMessage = (message: IncomingMessage) => {
    // Who is here doesn't wait for the drawing to be ready.
    if (handlePresence(message) || !canvasEngine) return;

    switch (message.type) {
      case 'canvas:draw':
        canvasEngine.onDrawMessage(message.data);
        break;

      case 'canvas:update':
        canvasEngine.OnUpdateMessage(message.data);
        break;

      case 'canvas:erase':
        canvasEngine.onEraseMessage(message.shapeId);
        break;

      case 'canvas:clear':
        canvasEngine.OnClearMessage();
        break;

      case 'error':
        console.error('WebSocket error:', message.message);
        break;

      default:
        console.warn('Unknown message type:', message);
    }
  };

  const { sendMessage } = useSocket({
    roomId,
    token: token || '',
    onMessage: handleOnMessage,
    onOpen: () => console.log('Connected'),
    // Without a connection there is no knowing who is still here.
    onClose: clearPresence,
  });

  useSendCursor(canvasRef, canvasEngine, roomId, sendMessage);
  useEffect(() => clearPresence, [clearPresence]);

  // Initialize canvas and controllers
  useEffect(() => {
    if (!token) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = new CanvasEngine(canvas, roomId, sendMessage);
    setCanvasEngine(draw);

    // Mouse event handlers with optimized state updates
    const handleMouseEvent = () => {
      const currentSelection = draw.getSelectedShape();
      const isSelected = !!currentSelection;
      const currentState = useIsShapeSelectedStore.getState().isShapeSelected;
      if (isSelected !== currentState) {
        useIsShapeSelectedStore.setState({ isShapeSelected: isSelected });
      }
    };

    canvas.addEventListener('mousedown', handleMouseEvent);
    canvas.addEventListener('mouseup', handleMouseEvent);

    return () => {
      draw.destroy();
      canvas.removeEventListener('mousedown', handleMouseEvent);
      canvas.removeEventListener('mouseup', handleMouseEvent);
    };
  }, [roomId, sendMessage, setCanvasEngine, token]);

  useEffect(() => {
    canvasEngine?.setGrid(grid);
  }, [canvasEngine, grid]);

  // White or dark board
  useEffect(() => {
    canvasEngine?.setBoardTheme(theme);
    document.documentElement.dataset.board = theme;
    return () => {
      delete document.documentElement.dataset.board;
    };
  }, [canvasEngine, theme]);

  // Update selected tool
  useEffect(() => {
    if (!canvasEngine) return;

    const currentTool = canvasEngine.getSelectedTool();
    if (currentTool !== selectedTool) {
      canvasEngine.setSelectedTool(selectedTool);
    }
  }, [canvasEngine, selectedTool]);

  // Canvas sizing
  useEffect(() => {
    if (!canvasEngine) return;

    const handleResize = () => {
      canvasEngine.resize();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canvasEngine]);

  // Cursor style
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.style.cursor = cursorStyles[selectedTool] || cursorStyles.default;
    }
  }, [selectedTool]);

  // Style properties update
  useEffect(() => {
    if (!canvasEngine) return;

    canvasEngine.setStrokeColor(strokeColor);
    canvasEngine.setFillColor(backgroundColor);
    canvasEngine.setStrokeWidth(strokeWidth);
    canvasEngine.setStrokeStyle(strokeStyle);
    canvasEngine.setRoughness(roughness);
    canvasEngine.setFillStyle(fillStyle);
  }, [
    canvasEngine,
    strokeColor,
    backgroundColor,
    strokeWidth,
    strokeStyle,
    roughness,
    fillStyle,
  ]);

  if (!token) {
    return null;
  }

  return (
    <>
      <CanvasHeader roomId={roomId} sendMessage={sendMessage} />

      <Sidebar roomId={roomId} sendMessage={sendMessage} selectedTool={selectedTool} />
      <canvas ref={canvasRef} className='canvas-surface fixed inset-0 z-0 h-screen w-screen touch-none' />
      {canvasEngine && <LiveCursors engine={canvasEngine} cursors={cursors} />}
      {/* Mobile bottom toolbar — phones and tablets */}
      <MobileToolbar />
      <CanvasZoom />
    </>
  );
};

export default React.memo(Canvas);
