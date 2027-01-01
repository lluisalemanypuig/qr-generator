import { CanvasRef, QrMatrix, QrMatrixRef } from '@utils/types';
import { AlignmentShape, PointShape } from '@workbench/enums/shapes';
import { ColorAndShapeOptions } from '@workbench/options/color-shape';
import { ImageControl, ImageOptions } from '@workbench/options/image';
import { QualityOptions } from '@workbench/options/quality';
import { Circle, FabricImage, FabricObject, Polygon, Rect } from 'fabric';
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

function getAlignmentPatternCenters(version: number): number[] {
  if (version === 1) {
    return [];
  }

  const count = Math.floor(version / 7) + 2;
  const step =
    version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const centers = [6];
  for (
    let position = version * 4 + 10;
    centers.length < count;
    position -= step
  ) {
    centers.splice(1, 0, position);
  }
  return centers;
}

function isAlignmentModule(x: number, y: number, size: number): boolean {
  const version = (size - 17) / 4;
  const centers = getAlignmentPatternCenters(version);
  return centers.some((centerX, xIndex) =>
    centers.some((centerY, yIndex) => {
      if (
        (xIndex === 0 && yIndex === 0) ||
        (xIndex === 0 && yIndex === centers.length - 1) ||
        (xIndex === centers.length - 1 && yIndex === 0)
      ) {
        return false;
      }
      return Math.abs(x - centerX) <= 2 && Math.abs(y - centerY) <= 2;
    }),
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
    case 'Round edges':
    case 'Round edge':
      return new Rect({ ...common, width: size, height: size, rx: size * 0.3 });
    case 'Triangle mesh':
      return new Polygon(
        [
          { x: 0, y: 0 },
          { x: size, y: 0 },
          { x: size / 2, y: size },
        ],
        common,
      );
    default:
      return new Rect({ ...common, width: size, height: size });
  }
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
      if (!dark) {
        return;
      }

      const isAlignment = isAlignmentModule(x, y, size);
      objects.push(
        createModule(
          leftOffset + x * cellSize,
          topOffset + y * cellSize,
          cellSize,
          isAlignment ? options.alignmentShape : options.pointShape,
          options.fillColor.id,
          options.borderColor.id,
        ),
      );
    });
  });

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
