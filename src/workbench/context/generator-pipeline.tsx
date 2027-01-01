import { isNotDefined } from '@utils/defined';
import { CanvasRef, QrMatrix, QrMatrixRef } from '@utils/types';
import {
  useUpdateAlignmentShape,
  useUpdateBackgroundTransparency,
  useUpdateBorderColor,
  useUpdateFillColor,
  useUpdatePointShape,
} from '@workbench/actions/colors';
import { useDownloadSvg } from '@workbench/actions/download';
import {
  useGenerateCanvasFromtext,
  useRefreshCanvas,
} from '@workbench/actions/render';
import { Color } from '@workbench/enums/colors';
import { AlignmentShape, PointShape } from '@workbench/enums/shapes';
import { ColorAndShapeOptions } from '@workbench/options/color-shape';
import { ImageControl, ImageOptions } from '@workbench/options/image';
import { QualityOptions } from '@workbench/options/quality';
import { FabricObject } from 'fabric';
import {
  createContext,
  PropsWithChildren,
  RefObject,
  useContext,
  useRef,
} from 'react';
import { useUpdateImageObjects } from '../actions/render';

interface GeneratorPipelineContextType {
  canvasRef: CanvasRef;
  matrix: QrMatrixRef;
  qrObjects: RefObject<FabricObject[]>;
  imageObjects: RefObject<FabricObject[]>;

  generateQrFromText: (
    text: string,
    colorAndShape: ColorAndShapeOptions,
    imageControl: ImageControl,
    imageOptions: ImageOptions,
    quality: QualityOptions,
  ) => void;
  regenerateQr: (
    colorAndShape: ColorAndShapeOptions,
    imageControl: ImageControl,
    imageOptions: ImageOptions,
    quality: QualityOptions,
  ) => void;
  updateImage: (control: ImageControl, options: ImageOptions) => void;
  refreshCanvas: () => void;
  downloadSvg: () => void;

  updateFillColor: (c: Color) => void;
  updateBorderColor: (c: Color) => void;
  updatePointShape: (s: PointShape, options: ColorAndShapeOptions) => void;
  updateAlignmentShape: (
    s: AlignmentShape,
    options: ColorAndShapeOptions,
  ) => void;
  updateBackgroundTransparency: (t: boolean) => void;
}

const GeneratorPipelineContext =
  createContext<GeneratorPipelineContextType | null>(null);

interface GeneratorProviderProps extends PropsWithChildren {
  canvasRef: CanvasRef;
}

export function GeneratorPipelineProvider({
  children,
  canvasRef,
}: GeneratorProviderProps) {
  const matrix = useRef<QrMatrix | null>(null);
  const qrObjects = useRef<FabricObject[]>([]);
  const imageObjects = useRef<FabricObject[]>([]);
  const currentText = useRef<string | null>(null);
  const refreshCanvas = useRefreshCanvas(canvasRef);
  const updateImage = useUpdateImageObjects(
    canvasRef,
    imageObjects,
    refreshCanvas,
  );
  const renderQrFromText = useGenerateCanvasFromtext(
    canvasRef,
    matrix,
    qrObjects,
    refreshCanvas,
    updateImage,
  );
  const generateQrFromText = (
    text: string,
    colorAndShape: ColorAndShapeOptions,
    imageControl: ImageControl,
    imageOptions: ImageOptions,
    quality: QualityOptions,
  ) => {
    renderQrFromText(text, colorAndShape, imageControl, imageOptions, quality);
    currentText.current = text;
  };
  const regenerateQr = (
    colorAndShape: ColorAndShapeOptions,
    imageControl: ImageControl,
    imageOptions: ImageOptions,
    quality: QualityOptions,
  ) => {
    if (currentText.current !== null) {
      renderQrFromText(
        currentText.current,
        colorAndShape,
        imageControl,
        imageOptions,
        quality,
      );
    }
  };
  const updateFillColor = useUpdateFillColor(
    canvasRef,
    qrObjects,
    refreshCanvas,
  );
  const updateBorderColor = useUpdateBorderColor(
    canvasRef,
    qrObjects,
    refreshCanvas,
  );
  const updatePointShape = useUpdatePointShape(
    canvasRef,
    matrix,
    qrObjects,
    imageObjects,
    refreshCanvas,
  );
  const updateAlignmentShape = useUpdateAlignmentShape(
    canvasRef,
    matrix,
    qrObjects,
    imageObjects,
    refreshCanvas,
  );
  const updateBackgroundTransparency = useUpdateBackgroundTransparency(
    canvasRef,
    refreshCanvas,
  );

  return (
    <GeneratorPipelineContext.Provider
      value={{
        canvasRef,
        matrix,
        qrObjects,
        imageObjects,
        generateQrFromText,
        regenerateQr,
        updateImage,
        refreshCanvas,
        downloadSvg: useDownloadSvg(canvasRef),
        updateFillColor,
        updateBorderColor,
        updatePointShape,
        updateAlignmentShape,
        updateBackgroundTransparency,
      }}
    >
      {children}
    </GeneratorPipelineContext.Provider>
  );
}

export function useGeneratorPipelineContext() {
  const context = useContext(GeneratorPipelineContext);

  if (isNotDefined(context)) {
    throw new Error(
      'useGeneratorPipelineContext must be used inside GeneratorPipelineProvider',
    );
  }

  return context;
}
