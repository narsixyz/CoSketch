'use client';

import React, { useEffect, useRef } from 'react';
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

  const handleOnMessage = (message: IncomingMessage) => {
    if (!canvasEngine) return;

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

      case 'user:connected':
        toast('Someone joined the board', { icon: <UserPlus size={18} /> });
        break;

      case 'user:disconnected':
        toast('Someone left the board', { icon: <UserMinus size={18} /> });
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
    onClose: () => console.log('Disconnected'),
  });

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
      {/* Mobile bottom toolbar — phones and tablets */}
      <MobileToolbar />
      <CanvasZoom />
    </>
  );
};

export default React.memo(Canvas);
