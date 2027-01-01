import { isNotDefined } from '@utils/defined';
import { CanvasRef, QrMatrixRef } from '@utils/types';
import { replaceQrObjects } from '@workbench/actions/render';
import { Color } from '@workbench/enums/colors';
import { AlignmentShape, PointShape } from '@workbench/enums/shapes';
import { ColorAndShapeOptions } from '@workbench/options/color-shape';
import { FabricObject } from 'fabric';
import { RefObject } from 'react';

function assertCanvasDefined(
  canvas: CanvasRef['current'],
): asserts canvas is NonNullable<CanvasRef['current']> {
  if (isNotDefined(canvas)) {
    throw new Error('Canvas undefined');
  }
}

export function useUpdateFillColor(
  canvasRef: CanvasRef,
  objectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  return (color: Color) => {
    assertCanvasDefined(canvasRef.current);
    objectsRef.current.forEach((object) => object.set('fill', color.id));
    refreshCanvas();
  };
}

export function useUpdateBorderColor(
  canvasRef: CanvasRef,
  objectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  return (color: Color) => {
    assertCanvasDefined(canvasRef.current);
    objectsRef.current.forEach((object) => object.set('stroke', color.id));
    refreshCanvas();
  };
}

function useUpdateShape<T extends PointShape | AlignmentShape>(
  canvasRef: CanvasRef,
  matrixRef: QrMatrixRef,
  objectsRef: RefObject<FabricObject[]>,
  imageObjectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  return (shape: T, options: ColorAndShapeOptions) => {
    assertCanvasDefined(canvasRef.current);
    if (matrixRef.current) {
      replaceQrObjects(
        canvasRef.current,
        objectsRef,
        matrixRef.current,
        options,
        imageObjectsRef,
      );
      refreshCanvas();
    }
  };
}

export function useUpdatePointShape(
  canvasRef: CanvasRef,
  matrixRef: QrMatrixRef,
  objectsRef: RefObject<FabricObject[]>,
  imageObjectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  return useUpdateShape<PointShape>(
    canvasRef,
    matrixRef,
    objectsRef,
    imageObjectsRef,
    refreshCanvas,
  );
}

export function useUpdateAlignmentShape(
  canvasRef: CanvasRef,
  matrixRef: QrMatrixRef,
  objectsRef: RefObject<FabricObject[]>,
  imageObjectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  return useUpdateShape<AlignmentShape>(
    canvasRef,
    matrixRef,
    objectsRef,
    imageObjectsRef,
    refreshCanvas,
  );
}

export function useUpdateBackgroundTransparency(
  canvasRef: CanvasRef,
  refreshCanvas: () => void,
) {
  return (transparent: boolean) => {
    assertCanvasDefined(canvasRef.current);
    canvasRef.current.backgroundColor = transparent ? 'transparent' : '#ffffff';
    refreshCanvas();
  };
}
