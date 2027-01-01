import { QrMatrix } from '@utils/types';

export type RoundEdgePrimitive =
  | {
      type: 'rectangle';
      x: number;
      y: number;
      width: number;
      height: number;
    }
  | {
      type: 'quarter-circle' | 'complementary-quarter-circle';
      x: number;
      y: number;
      radius: number;
      startAngle: 0 | 90 | 180 | 270;
    };

function isWithinFinderPattern(x: number, y: number, size: number): boolean {
  return (
    (x <= 7 && y <= 7) || (x >= size - 7 && y <= 7) || (x <= 7 && y >= size - 7)
  );
}

export function getRoundEdgePrimitives(
  matrix: QrMatrix,
  outerX: number,
  outerY: number,
  outerSize: number,
  drawAlignmentPatterns: boolean,
): RoundEdgePrimitive[] {
  const qrSize = matrix.length;
  const qrCellSize = outerSize / qrSize;
  const halfCell = qrCellSize / 2;
  const primitives: RoundEdgePrimitive[] = [];

  const isCellSet = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < qrSize && y < qrSize && matrix[y][x];

  for (let x = 0; x < qrSize; x += 1) {
    for (let y = 0; y < qrSize; y += 1) {
      const withinFinderPattern = isWithinFinderPattern(x, y, qrSize);
      if (drawAlignmentPatterns !== withinFinderPattern) {
        continue;
      }

      const baseX = outerX + x * qrCellSize;
      const baseY = outerY + y * qrCellSize;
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
          primitives.push({
            type: 'rectangle',
            x: baseX,
            y: baseY,
            width: qrCellSize,
            height: qrCellSize,
          });
        } else {
          if (cornerA) {
            primitives.push({
              type: 'quarter-circle',
              x: baseX,
              y: baseY,
              radius: halfCell,
              startAngle: 90,
            });
          } else {
            primitives.push({
              type: 'rectangle',
              x: baseX,
              y: baseY,
              width: halfCell,
              height: halfCell,
            });
          }

          if (cornerB) {
            primitives.push({
              type: 'quarter-circle',
              x: baseX,
              y: baseY,
              radius: halfCell,
              startAngle: 0,
            });
          } else {
            primitives.push({
              type: 'rectangle',
              x: baseX + halfCell,
              y: baseY,
              width: halfCell,
              height: halfCell,
            });
          }

          if (cornerC) {
            primitives.push({
              type: 'quarter-circle',
              x: baseX,
              y: baseY,
              radius: halfCell,
              startAngle: 270,
            });
          } else {
            primitives.push({
              type: 'rectangle',
              x: baseX + halfCell,
              y: baseY + halfCell,
              width: halfCell,
              height: halfCell,
            });
          }

          if (cornerD) {
            primitives.push({
              type: 'quarter-circle',
              x: baseX,
              y: baseY,
              radius: halfCell,
              startAngle: 180,
            });
          } else {
            primitives.push({
              type: 'rectangle',
              x: baseX,
              y: baseY + halfCell,
              width: halfCell,
              height: halfCell,
            });
          }
        }
      } else {
        if (cellXm1Y && cellXYm1) {
          primitives.push({
            type: 'complementary-quarter-circle',
            x: baseX,
            y: baseY,
            radius: halfCell,
            startAngle: 90,
          });
        }
        if (cellXYm1 && cellXp1Y) {
          primitives.push({
            type: 'complementary-quarter-circle',
            x: baseX,
            y: baseY,
            radius: halfCell,
            startAngle: 0,
          });
        }
        if (cellXp1Y && cellXYp1) {
          primitives.push({
            type: 'complementary-quarter-circle',
            x: baseX,
            y: baseY,
            radius: halfCell,
            startAngle: 270,
          });
        }
        if (cellXYp1 && cellXm1Y) {
          primitives.push({
            type: 'complementary-quarter-circle',
            x: baseX,
            y: baseY,
            radius: halfCell,
            startAngle: 180,
          });
        }
      }
    }
  }

  return primitives;
}
