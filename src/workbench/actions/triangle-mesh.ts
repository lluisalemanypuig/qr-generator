import { QrMatrix } from '@utils/types';

type TrianglePoints = [[number, number], [number, number], [number, number]];

export type TriangleMeshPrimitive =
  | {
      type: 'rectangle';
      x: number;
      y: number;
      width: number;
      height: number;
    }
  | {
      type: 'triangle';
      x: number;
      y: number;
      points: TrianglePoints;
    };

function isWithinFinderPattern(x: number, y: number, size: number): boolean {
  return (
    (x <= 7 && y <= 7) || (x >= size - 7 && y <= 7) || (x <= 7 && y >= size - 7)
  );
}

export function getTriangleMeshPrimitives(
  matrix: QrMatrix,
  outerX: number,
  outerY: number,
  outerSize: number,
  drawAlignmentPatterns: boolean,
): TriangleMeshPrimitive[] {
  const qrSize = matrix.length;
  const cellSize = outerSize / qrSize;
  const halfCell = cellSize / 2;
  const primitives: TriangleMeshPrimitive[] = [];

  const isCellSet = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < qrSize && y < qrSize && matrix[y][x];

  const addRectangle = (
    x: number,
    y: number,
    width: number,
    height: number,
  ) => {
    primitives.push({ type: 'rectangle', x, y, width, height });
  };
  const addTriangle = (x: number, y: number, points: TrianglePoints) => {
    primitives.push({ type: 'triangle', x, y, points });
  };

  for (let x = 0; x < qrSize; x += 1) {
    for (let y = 0; y < qrSize; y += 1) {
      const withinFinderPattern = isWithinFinderPattern(x, y, qrSize);
      if (drawAlignmentPatterns !== withinFinderPattern) {
        continue;
      }

      const baseX = outerX + x * cellSize;
      const baseY = outerY + y * cellSize;
      const cellXm1Ym1 = isCellSet(x - 1, y - 1);
      const cellXm1Y = isCellSet(x - 1, y);
      const cellXm1Yp1 = isCellSet(x - 1, y + 1);
      const cellXYm1 = isCellSet(x, y - 1);
      const cellXY = isCellSet(x, y);
      const cellXYp1 = isCellSet(x, y + 1);
      const cellXp1Ym1 = isCellSet(x + 1, y - 1);
      const cellXp1Y = isCellSet(x + 1, y);
      const cellXp1Yp1 = isCellSet(x + 1, y + 1);

      if (cellXY) {
        const cornerA = !cellXm1Y && !cellXm1Ym1 && !cellXYm1;
        const cornerB = !cellXYm1 && !cellXp1Ym1 && !cellXp1Y;
        const cornerC = !cellXp1Y && !cellXp1Yp1 && !cellXYp1;
        const cornerD = !cellXYp1 && !cellXm1Yp1 && !cellXm1Y;

        if (!cornerA && !cornerB && !cornerC && !cornerD) {
          addRectangle(baseX, baseY, cellSize, cellSize);
          continue;
        }

        if (cornerA) {
          addTriangle(baseX, baseY, [
            [halfCell, 0],
            [halfCell, halfCell],
            [0, halfCell],
          ]);
        } else {
          addRectangle(baseX, baseY, halfCell, halfCell);
        }

        if (cornerB) {
          addTriangle(baseX + halfCell, baseY, [
            [0, 0],
            [0, halfCell],
            [halfCell, halfCell],
          ]);
        } else {
          addRectangle(baseX + halfCell, baseY, halfCell, halfCell);
        }

        if (cornerC) {
          addTriangle(baseX + halfCell, baseY + halfCell, [
            [0, 0],
            [halfCell, 0],
            [0, halfCell],
          ]);
        } else {
          addRectangle(baseX + halfCell, baseY + halfCell, halfCell, halfCell);
        }

        if (cornerD) {
          addTriangle(baseX, baseY + halfCell, [
            [0, 0],
            [halfCell, halfCell],
            [halfCell, 0],
          ]);
        } else {
          addRectangle(baseX, baseY + halfCell, halfCell, halfCell);
        }
      } else {
        if (cellXm1Y && cellXYm1) {
          addTriangle(baseX, baseY, [
            [0, 0],
            [halfCell, 0],
            [0, halfCell],
          ]);
        }
        if (cellXYm1 && cellXp1Y) {
          addTriangle(baseX + halfCell, baseY, [
            [0, 0],
            [halfCell, 0],
            [halfCell, halfCell],
          ]);
        }
        if (cellXp1Y && cellXYp1) {
          addTriangle(baseX + halfCell, baseY + halfCell, [
            [halfCell, 0],
            [halfCell, halfCell],
            [0, halfCell],
          ]);
        }
        if (cellXYp1 && cellXm1Y) {
          addTriangle(baseX, baseY + halfCell, [
            [halfCell, halfCell],
            [0, halfCell],
            [0, 0],
          ]);
        }
      }
    }
  }

  return primitives;
}
