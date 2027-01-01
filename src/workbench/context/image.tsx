import { isNotDefined } from '@utils/defined';
import { Color } from '@workbench/enums/colors';
import { ImageBackgroundShape } from '@workbench/enums/shapes';
import { ImageControl, ImageOptions } from '@workbench/options/image';
import { createContext, ReactNode, useContext, useRef, useState } from 'react';
import { useGeneratorPipelineContext } from './generator-pipeline';

interface Image {
  controlValues: ImageControl;
  options: React.RefObject<ImageOptions>;

  setImage: (image: string | undefined) => void;
  setImageFromFile: (file: File | undefined) => void;
  setComponentsDisabled: (v: boolean) => void;
  setBackgroundComponentsDisabled: (v: boolean) => void;
  setImageSize: (size: number) => void;
  setBackgroundShape: (shape: ImageBackgroundShape) => void;
  setBackgroundColor: (backgroundColor: Color) => void;
  setBackgroundBorderColor: (backgroundBorderColor: Color) => void;
  setBackgroundSize: (size: number) => void;
}

const ImageContext = createContext<Image | null>(null);

export function ImageProvider({ children }: { children: ReactNode }) {
  const { updateImage } = useGeneratorPipelineContext();
  const [controlValues, setControlValues] = useState<ImageControl>({
    componentsDisabled: true,
    backgroundComponentsDisabled: true,
    image: undefined,
    backgroundShape: 'None',
  });

  const setComponentsDisabled = (componentsDisabled: boolean) => {
    const next = {
      ...controlValues,
      componentsDisabled,
    };
    setControlValues(next);
    updateImage(next, options.current);
  };

  const setBackgroundComponentsDisabled = (
    backgroundComponentsDisabled: boolean,
  ) => {
    const next = {
      ...controlValues,
      backgroundComponentsDisabled,
    };
    setControlValues(next);
    updateImage(next, options.current);
  };

  const setImage = (image: string | undefined) => {
    const next = {
      ...controlValues,
      image,
      componentsDisabled: image === undefined,
    };
    setControlValues(next);
    updateImage(next, options.current);
  };

  const setImageFromFile = (file: File | undefined) => {
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        console.error('Unable to read selected image as a data URL');
        return;
      }
      setImage(reader.result);
    };
    reader.onerror = () => {
      console.error('Unable to read selected image', reader.error);
    };
    reader.readAsDataURL(file);
  };

  const setBackgroundShape = (backgroundShape: ImageBackgroundShape) => {
    const next = {
      ...controlValues,
      backgroundShape,
      backgroundComponentsDisabled: backgroundShape === 'None',
    };
    setControlValues(next);
    updateImage(next, options.current);
  };

  const options = useRef<ImageOptions>({
    imageSize: 1,
    backgroundColor: { name: 'White', id: 'white' },
    backgroundBorderColor: { name: 'Black', id: 'black' },
    backgroundSize: 1,
  });

  const setImageSize = (imageSize: number) => {
    options.current.imageSize = imageSize;
    updateImage(controlValues, options.current);
  };

  const setBackgroundColor = (backgroundColor: Color) => {
    options.current.backgroundColor = backgroundColor;
    updateImage(controlValues, options.current);
  };

  const setBackgroundBorderColor = (backgroundBorderColor: Color) => {
    options.current.backgroundBorderColor = backgroundBorderColor;
    updateImage(controlValues, options.current);
  };

  const setBackgroundSize = (backgroundSize: number) => {
    options.current.backgroundSize = backgroundSize;
    updateImage(controlValues, options.current);
  };

  return (
    <ImageContext.Provider
      value={{
        controlValues,
        options,
        setImage,
        setImageFromFile,
        setComponentsDisabled,
        setBackgroundComponentsDisabled,
        setImageSize,
        setBackgroundShape,
        setBackgroundColor,
        setBackgroundBorderColor,
        setBackgroundSize,
      }}
    >
      {children}
    </ImageContext.Provider>
  );
}

export function useImageContext() {
  const context = useContext(ImageContext);

  if (isNotDefined(context)) {
    throw new Error('useImageContext must be used inside ImageContext');
  }

  return context;
}
