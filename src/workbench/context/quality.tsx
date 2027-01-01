import { isNotDefined } from '@utils/defined';
import { useColorAndShapeContext } from '@workbench/context/color-shape';
import { useGeneratorPipelineContext } from '@workbench/context/generator-pipeline';
import { useImageContext } from '@workbench/context/image';
import { ECC } from '@workbench/enums/quality';
import { QualityOptions } from '@workbench/options/quality';
import { createContext, ReactNode, useContext, useRef } from 'react';

interface Quality {
  options: React.RefObject<QualityOptions>;
  setECC: (ecc: ECC) => void;
}

const QualityContext = createContext<Quality | null>(null);

export function QualityProvider({ children }: { children: ReactNode }) {
  const { options: colorAndShape } = useColorAndShapeContext();
  const { controlValues: imageControl, options: imageOptions } =
    useImageContext();
  const { regenerateQr } = useGeneratorPipelineContext();
  const options = useRef<QualityOptions>({
    ecc: 'Low',
  });

  const setECC = (ecc: ECC) => {
    options.current.ecc = ecc;
    regenerateQr(
      colorAndShape.current,
      imageControl,
      imageOptions.current,
      options.current,
    );
  };

  return (
    <QualityContext.Provider
      value={{
        options,
        setECC,
      }}
    >
      {children}
    </QualityContext.Provider>
  );
}

export function useQualityContext() {
  const context = useContext(QualityContext);

  if (isNotDefined(context)) {
    throw new Error('useQualityContext must be used inside QualityContext');
  }

  return context;
}
