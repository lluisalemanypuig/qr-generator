import '@css';
import { isNotDefined } from '@utils/defined';
import { WorkBench } from '@workbench/work-bench';
import { Canvas } from 'fabric';
import { useEffect, useRef } from 'react';
import 'react-tabs/style/react-tabs.css';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 400;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);

  useEffect(() => {
    if (isNotDefined(canvasRef.current)) {
      return;
    }

    const canvas = new Canvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: '#ffffff',
    });

    fabricRef.current = canvas;
    canvas.renderAll();

    // Cleanup
    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  return (
    <div className="app vertical">
      <div className="outline-border">
        <canvas ref={canvasRef} />
      </div>

      <WorkBench canvas={fabricRef} />
    </div>
  );
}
