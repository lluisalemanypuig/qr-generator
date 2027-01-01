import { CanvasRef, QrMatrix, QrMatrixRef } from '@utils/types';
import { getRoundEdgePrimitives } from '@workbench/actions/round-edges';
import { getTriangleMeshPrimitives } from '@workbench/actions/triangle-mesh';
import { AlignmentShape, PointShape } from '@workbench/enums/shapes';
import { ColorAndShapeOptions } from '@workbench/options/color-shape';
import { ImageControl, ImageOptions } from '@workbench/options/image';
import { QualityOptions } from '@workbench/options/quality';
import {
  Circle,
  FabricImage,
  FabricObject,
  Path,
  Point,
  Polygon,
  Rect,
} from 'fabric';
import qrcodegen from 'nayuki-qr-code-generator';
import { RefObject, useRef } from 'react';

const ECC_BY_NAME: Record<QualityOptions['ecc'], qrcodegen.QrCode.Ecc> = {
  Low: qrcodegen.QrCode.Ecc.LOW,
  Medium: qrcodegen.QrCode.Ecc.MEDIUM,
  Quartile: qrcodegen.QrCode.Ecc.QUARTILE,
  High: qrcodegen.QrCode.Ecc.HIGH,
};

export function encodeQrMatrix(
  text: string,
  quality: QualityOptions,
): QrMatrix {
  const qr = qrcodegen.QrCode.encodeText(text, ECC_BY_NAME[quality.ecc]);
  return Array.from({ length: qr.size }, (_, y) =>
    Array.from({ length: qr.size }, (_, x) => qr.getModule(x, y)),
  );
}

function isFinderPatternModule(x: number, y: number, size: number): boolean {
  return (
    (x <= 7 && y <= 7) || (x >= size - 7 && y <= 7) || (x <= 7 && y >= size - 7)
  );
}

function createModule(
  left: number,
  top: number,
  size: number,
  shape: PointShape | AlignmentShape,
  fill: string,
  stroke: string,
): FabricObject {
  const common = {
    left,
    top,
    originX: 'left' as const,
    originY: 'top' as const,
    fill,
    stroke,
    strokeWidth: size * 0.035,
    selectable: false,
    evented: false,
    objectCaching: false,
  };

  switch (shape) {
    case 'Circle':
      return new Circle({ ...common, radius: size / 2 });
    default:
      return new Rect({ ...common, width: size, height: size });
  }
}

type ModuleCorner = 'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft';

function createQuarterPath(
  left: number,
  top: number,
  size: number,
  corner: ModuleCorner,
  complementary: boolean,
  fill: string,
  stroke: string,
): FabricObject {
  const half = size / 2;
  const geometry: Record<
    ModuleCorner,
    {
      center: [number, number];
      start: [number, number];
      end: [number, number];
      outer: [number, number];
    }
  > = {
    topLeft: {
      center: [half, half],
      start: [0, half],
      end: [half, 0],
      outer: [0, 0],
    },
    topRight: {
      center: [half, half],
      start: [half, 0],
      end: [size, half],
      outer: [size, 0],
    },
    bottomRight: {
      center: [half, half],
      start: [size, half],
      end: [half, size],
      outer: [size, size],
    },
    bottomLeft: {
      center: [half, half],
      start: [half, size],
      end: [0, half],
      outer: [0, size],
    },
  };
  const { center, start, end, outer } = geometry[corner];
  const path = complementary
    ? `M ${outer[0]} ${outer[1]} L ${start[0]} ${start[1]} A ${half} ${half} 0 0 1 ${end[0]} ${end[1]} Z`
    : `M ${center[0]} ${center[1]} L ${start[0]} ${start[1]} A ${half} ${half} 0 0 1 ${end[0]} ${end[1]} Z`;
  const pathLeft =
    left + (corner === 'topRight' || corner === 'bottomRight' ? half : 0);
  const pathTop =
    top + (corner === 'bottomRight' || corner === 'bottomLeft' ? half : 0);

  return new Path(path, {
    left: pathLeft,
    top: pathTop,
    originX: 'left',
    originY: 'top',
    fill,
    stroke,
    strokeWidth: 1,
    selectable: false,
    evented: false,
    objectCaching: false,
  });
}

function createRoundEdgeFabricObjects(
  matrix: QrMatrix,
  outerX: number,
  outerY: number,
  outerSize: number,
  drawAlignmentPatterns: boolean,
  fill: string,
  stroke: string,
): FabricObject[] {
  const corners: Record<0 | 90 | 180 | 270, ModuleCorner> = {
    90: 'topLeft',
    0: 'topRight',
    270: 'bottomRight',
    180: 'bottomLeft',
  };
  const common = {
    fill,
    stroke,
    strokeWidth: 1,
    selectable: false,
    evented: false,
    objectCaching: false,
    originX: 'left' as const,
    originY: 'top' as const,
  };

  return getRoundEdgePrimitives(
    matrix,
    outerX,
    outerY,
    outerSize,
    drawAlignmentPatterns,
  ).map((primitive) => {
    if (primitive.type === 'rectangle') {
      return new Rect({
        ...common,
        left: primitive.x,
        top: primitive.y,
        width: primitive.width,
        height: primitive.height,
      });
    }

    return createQuarterPath(
      primitive.x,
      primitive.y,
      primitive.radius * 2,
      corners[primitive.startAngle],
      primitive.type === 'complementary-quarter-circle',
      fill,
      stroke,
    );
  });
}

function createAlignmentCircleObjects(
  matrixSize: number,
  leftOffset: number,
  topOffset: number,
  cellSize: number,
  fill: string,
  stroke: string,
): FabricObject[] {
  const finderCenters: [number, number][] = [
    [3, 3],
    [matrixSize - 4, 3],
    [3, matrixSize - 4],
  ];

  return finderCenters.flatMap(([x, y]) => {
    const centerX = leftOffset + (x + 0.5) * cellSize;
    const centerY = topOffset + (y + 0.5) * cellSize;

    return [
      { radius: 3.5 * cellSize, fill, stroke },
      { radius: 2.5 * cellSize, fill: '#ffffff', stroke: '#ffffff' },
      { radius: 1.5 * cellSize, fill, stroke },
    ].map(
      ({ radius, fill: circleFill, stroke: circleStroke }) =>
        new Circle({
          left: centerX - radius,
          top: centerY - radius,
          originX: 'left',
          originY: 'top',
          radius,
          fill: circleFill,
          stroke: circleStroke,
          strokeWidth: 1,
          selectable: false,
          evented: false,
          objectCaching: false,
        }),
    );
  });
}

function createTriangleMeshFabricObjects(
  matrix: QrMatrix,
  outerX: number,
  outerY: number,
  outerSize: number,
  drawAlignmentPatterns: boolean,
  fill: string,
  stroke: string,
): FabricObject[] {
  const common = {
    fill,
    stroke,
    strokeWidth: 1,
    selectable: false,
    evented: false,
    objectCaching: false,
    originX: 'left' as const,
    originY: 'top' as const,
  };

  return getTriangleMeshPrimitives(
    matrix,
    outerX,
    outerY,
    outerSize,
    drawAlignmentPatterns,
  ).map((primitive) => {
    if (primitive.type === 'rectangle') {
      return new Rect({
        ...common,
        left: primitive.x,
        top: primitive.y,
        width: primitive.width,
        height: primitive.height,
      });
    }

    const triangle = new Polygon(
      primitive.points.map(([x, y]) => ({ x, y })),
      common,
    );
    triangle.setPositionByOrigin(
      new Point(primitive.x, primitive.y),
      'left',
      'top',
    );
    return triangle;
  });
}

export function createQrObjects(
  matrix: QrMatrix,
  canvas: NonNullable<CanvasRef['current']>,
  options: ColorAndShapeOptions,
): FabricObject[] {
  const size = matrix.length;
  const cellSize = Math.min(canvas.getWidth(), canvas.getHeight()) / (size + 8);
  const leftOffset = (canvas.getWidth() - size * cellSize) / 2;
  const topOffset = (canvas.getHeight() - size * cellSize) / 2;
  const objects: FabricObject[] = [];

  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      const isFinderPattern = isFinderPatternModule(x, y, size);
      const shape = isFinderPattern
        ? options.alignmentShape
        : options.pointShape;
      const left = leftOffset + x * cellSize;
      const top = topOffset + y * cellSize;

      if (
        shape === 'Round edge' ||
        shape === 'Round edges' ||
        shape === 'Triangle mesh'
      ) {
        return;
      }

      if (isFinderPattern && shape === 'Circle') {
        return;
      }

      if (!dark) {
        return;
      }
      objects.push(
        createModule(
          left,
          top,
          cellSize,
          shape,
          options.fillColor.id,
          options.borderColor.id,
        ),
      );
    });
  });

  if (options.alignmentShape === 'Circle') {
    objects.push(
      ...createAlignmentCircleObjects(
        size,
        leftOffset,
        topOffset,
        cellSize,
        options.fillColor.id,
        options.borderColor.id,
      ),
    );
  } else if (options.alignmentShape === 'Round edge') {
    objects.push(
      ...createRoundEdgeFabricObjects(
        matrix,
        leftOffset,
        topOffset,
        size * cellSize,
        true,
        options.fillColor.id,
        options.borderColor.id,
      ),
    );
  } else if (options.alignmentShape === 'Triangle mesh') {
    objects.push(
      ...createTriangleMeshFabricObjects(
        matrix,
        leftOffset,
        topOffset,
        size * cellSize,
        true,
        options.fillColor.id,
        options.borderColor.id,
      ),
    );
  }

  if (options.pointShape === 'Triangle mesh') {
    objects.push(
      ...createTriangleMeshFabricObjects(
        matrix,
        leftOffset,
        topOffset,
        size * cellSize,
        false,
        options.fillColor.id,
        options.borderColor.id,
      ),
    );
  } else if (options.pointShape === 'Round edges') {
    objects.push(
      ...createRoundEdgeFabricObjects(
        matrix,
        leftOffset,
        topOffset,
        size * cellSize,
        false,
        options.fillColor.id,
        options.borderColor.id,
      ),
    );
  }

  return objects;
}

export function replaceQrObjects(
  canvas: NonNullable<CanvasRef['current']>,
  objectsRef: RefObject<FabricObject[]>,
  matrix: QrMatrix,
  options: ColorAndShapeOptions,
  imageObjectsRef?: RefObject<FabricObject[]>,
) {
  if (objectsRef.current.length > 0) {
    canvas.remove(...objectsRef.current);
  }

  objectsRef.current = createQrObjects(matrix, canvas, options);
  canvas.add(...objectsRef.current);
  imageObjectsRef?.current.forEach((object) =>
    canvas.bringObjectToFront(object),
  );
}

export function useGenerateCanvasFromtext(
  canvasRef: CanvasRef,
  matrixRef: QrMatrixRef,
  objectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
  updateImageObjects: (control: ImageControl, options: ImageOptions) => void,
) {
  const previousText = useRef<string | null>(null);
  const previousEcc = useRef<QualityOptions['ecc'] | null>(null);

  return (
    text: string,
    colorAndShape: ColorAndShapeOptions,
    imageControl: ImageControl,
    imageOptions: ImageOptions,
    quality: QualityOptions,
  ) => {
    if (text === previousText.current && quality.ecc === previousEcc.current) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error('Canvas undefined');
    }

    const matrix = encodeQrMatrix(text, quality);
    previousText.current = text;
    previousEcc.current = quality.ecc;
    matrixRef.current = matrix;
    canvas.backgroundColor = colorAndShape.transparentBackground
      ? 'transparent'
      : '#ffffff';
    replaceQrObjects(canvas, objectsRef, matrix, colorAndShape);
    updateImageObjects(imageControl, imageOptions);
    refreshCanvas();
  };
}

export function useUpdateImageObjects(
  canvasRef: CanvasRef,
  imageObjectsRef: RefObject<FabricObject[]>,
  refreshCanvas: () => void,
) {
  const requestId = useRef(0);
  const imageSource = useRef<string | undefined>(undefined);
  const imageObject = useRef<FabricImage | null>(null);
  const backgroundObject = useRef<FabricObject | null>(null);
  const backgroundShape = useRef<ImageControl['backgroundShape']>('None');
  const latestOptions = useRef<ImageOptions | null>(null);

  return (control: ImageControl, options: ImageOptions) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error('Canvas undefined');
    }

    latestOptions.current = options;
    const syncObjectsRef = () => {
      imageObjectsRef.current = [
        ...(backgroundObject.current ? [backgroundObject.current] : []),
        ...(imageObject.current ? [imageObject.current] : []),
      ];
    };

    const removeBackground = () => {
      if (backgroundObject.current) {
        canvas.remove(backgroundObject.current);
        backgroundObject.current = null;
      }
      backgroundShape.current = 'None';
    };

    const removeImage = () => {
      requestId.current += 1;
      if (imageObject.current) {
        canvas.remove(imageObject.current);
        imageObject.current = null;
      }
      imageSource.current = undefined;
    };

    if (control.componentsDisabled || !control.image) {
      removeBackground();
      removeImage();
      syncObjectsRef();
      refreshCanvas();
      return;
    }

    const width = canvas.getWidth();
    const height = canvas.getHeight();
    const centerX = width / 2;
    const centerY = height / 2;

    if (control.backgroundShape === 'None') {
      removeBackground();
    } else if (backgroundShape.current !== control.backgroundShape) {
      removeBackground();
      const diameter = Math.min(width, height) * 0.3 * options.backgroundSize;
      backgroundObject.current =
        control.backgroundShape === 'Circle'
          ? new Circle({
              left: centerX - diameter / 2,
              top: centerY - diameter / 2,
              originX: 'left',
              originY: 'top',
              radius: diameter / 2,
              fill: options.backgroundColor.id,
              stroke: options.backgroundBorderColor.id,
              strokeWidth: 1,
              selectable: false,
              evented: false,
            })
          : new Rect({
              left: centerX - diameter / 2,
              top: centerY - diameter / 2,
              originX: 'left',
              originY: 'top',
              width: diameter,
              height: diameter,
              fill: options.backgroundColor.id,
              stroke: options.backgroundBorderColor.id,
              strokeWidth: 1,
              selectable: false,
              evented: false,
            });
      backgroundShape.current = control.backgroundShape;
      canvas.add(backgroundObject.current);
    } else if (backgroundObject.current) {
      const diameter = Math.min(width, height) * 0.3 * options.backgroundSize;
      const style = {
        left: centerX - diameter / 2,
        top: centerY - diameter / 2,
        fill: options.backgroundColor.id,
        stroke: options.backgroundBorderColor.id,
      };
      if (backgroundShape.current === 'Circle') {
        backgroundObject.current.set({ ...style, radius: diameter / 2 });
      } else {
        backgroundObject.current.set({
          ...style,
          width: diameter,
          height: diameter,
        });
      }
    }

    const updateImageGeometry = (image: FabricImage, imageSize: number) => {
      const targetSize = Math.min(width, height) * 0.2 * imageSize;
      const sourceWidth = image.width || 1;
      const sourceHeight = image.height || 1;
      const scale = targetSize / Math.max(sourceWidth, sourceHeight);
      image.set({
        left: centerX - (sourceWidth * scale) / 2,
        top: centerY - (sourceHeight * scale) / 2,
        scaleX: scale,
        scaleY: scale,
        originX: 'left',
        originY: 'top',
        selectable: false,
        evented: false,
      });
    };

    if (imageSource.current !== control.image) {
      removeImage();
      imageSource.current = control.image;
      const currentRequest = ++requestId.current;
      void FabricImage.fromURL(control.image)
        .then((image) => {
          if (currentRequest !== requestId.current) {
            return;
          }

          const currentOptions = latestOptions.current;
          if (!currentOptions) {
            throw new Error('Image options unavailable');
          }
          updateImageGeometry(image, currentOptions.imageSize);
          imageObject.current = image;
          canvas.add(image);
          syncObjectsRef();
          refreshCanvas();
        })
        .catch((error: unknown) => {
          if (currentRequest === requestId.current) {
            console.error('Unable to load QR overlay image', error);
          }
        });
    } else if (imageObject.current) {
      updateImageGeometry(imageObject.current, options.imageSize);
    }

    if (imageObject.current) {
      canvas.bringObjectToFront(imageObject.current);
    }
    syncObjectsRef();

    refreshCanvas();
  };
}

export function useRefreshCanvas(canvasRef: CanvasRef) {
  return () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error('Canvas undefined');
    }
    canvas.renderAll();
  };
}
