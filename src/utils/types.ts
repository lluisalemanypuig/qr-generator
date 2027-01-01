import { Canvas } from 'fabric';

export type CanvasRef = React.RefObject<Canvas | null>;

export type QrMatrix = boolean[][];

export type QrMatrixRef = React.RefObject<QrMatrix | null>;
