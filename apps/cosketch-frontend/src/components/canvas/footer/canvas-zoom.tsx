'use client';

import { Minus, Plus } from 'lucide-react';
import { useCanvasEngineStore } from '@/stores/canvas.store';
import { useViewportStore } from '@/stores/viewport.store';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;

const CanvasZoom = () => {
  const zoom = useViewportStore(s => s.zoom);
  const { canvasEngine } = useCanvasEngineStore();

  return (
    <div className='canvas-panel fixed bottom-4 left-4 z-10 hidden items-center p-1 lg:flex'>
      <button className='canvas-btn canvas-tool' aria-label='Zoom out' disabled={zoom <= MIN_ZOOM} onClick={() => canvasEngine?.zoomBy(1 / 1.1)}>
        <Minus size={16} />
      </button>
      <button className='canvas-btn canvas-zoom' aria-label='Back to 100%' onClick={() => canvasEngine?.zoomBy(1 / zoom)}>
        {Math.round(zoom * 100)}%
      </button>
      <button className='canvas-btn canvas-tool' aria-label='Zoom in' disabled={zoom >= MAX_ZOOM} onClick={() => canvasEngine?.zoomBy(1.1)}>
        <Plus size={16} />
      </button>
    </div>
  );
};

export default CanvasZoom;
