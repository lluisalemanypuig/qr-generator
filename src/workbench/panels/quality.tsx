import { ECCSelect } from '@workbench/components/ecc-select';
import { LabelLeftAligned } from '@workbench/components/labels';
import { VerticalSpace } from '@workbench/components/spaces';
import { useColorAndShapeContext } from '@workbench/context/color-shape';
import { useGeneratorPipelineContext } from '@workbench/context/generator-pipeline';
import { useImageContext } from '@workbench/context/image';
import { useQualityContext } from '@workbench/context/quality';

export function QualityPanel() {
  const { options: quality, setECC } = useQualityContext();
  const { options: colorAndShape } = useColorAndShapeContext();
  const { controlValues: imageControl, options: imageOptions } =
    useImageContext();
  const { regenerateQr } = useGeneratorPipelineContext();

  const updateECC = (ecc: Parameters<typeof setECC>[0]) => {
    setECC(ecc);
    regenerateQr(
      colorAndShape.current,
      imageControl,
      imageOptions.current,
      quality.current,
    );
  };

  return (
    <>
      <VerticalSpace />
      <div className="horizontal col-4">
        <LabelLeftAligned text={'ECC'} />
        <ECCSelect setECC={updateECC} />
      </div>
    </>
  );
}
