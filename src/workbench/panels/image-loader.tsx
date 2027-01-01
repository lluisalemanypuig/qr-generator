import '@css';
import { ColorSelect } from '@workbench/components/color-select';
import { LabelLeftAligned } from '@workbench/components/labels';
import { RangeSelect } from '@workbench/components/range-select';
import { ShapeSelect } from '@workbench/components/shape-select';
import { VerticalSpace } from '@workbench/components/spaces';
import { useImageContext } from '@workbench/context/image';
import { ALL_IMAGE_BACKGROUND_SHAPES } from '@workbench/enums/shapes';
import { useRef } from 'react';

export function ImageLoaderPanel() {
  const fileInput = useRef<HTMLInputElement | null>(null);
  const {
    controlValues,
    options,
    setImage,
    setImageSize,
    setBackgroundColor,
    setBackgroundBorderColor,
    setBackgroundShape,
    setBackgroundSize,
  } = useImageContext();

  const loadImage = () => {
    fileInput.current?.click();
  };

  const removeImage = () => {
    setImage(undefined);
  };

  const onImageSelected = (file: File | undefined) => {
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

  return (
    <>
      <VerticalSpace />
      <div className="horizontal col-1-3">
        <div className="vertical">
          <button onClick={loadImage}>Load image</button>
          <input
            ref={fileInput}
            accept="image/*"
            hidden
            onChange={(event) => {
              onImageSelected(event.target.files?.[0]);
              event.target.value = '';
            }}
            type="file"
          />
          <button
            onClick={removeImage}
            disabled={controlValues.componentsDisabled}
          >
            Remove image
          </button>
        </div>
        <div className="vertical">
          <div className="horizontal col-3">
            <LabelLeftAligned text={'Image size'} />
            <RangeSelect
              disabled={controlValues.componentsDisabled}
              setValue={setImageSize}
            />
            <LabelLeftAligned text={'%'} />
          </div>
          <div className="horizontal col-3">
            <LabelLeftAligned text={'Background shape'} />
            <ShapeSelect
              defaultValue={controlValues.backgroundShape}
              disabled={controlValues.componentsDisabled}
              allValues={ALL_IMAGE_BACKGROUND_SHAPES}
              setShape={setBackgroundShape}
            />
          </div>
          <div className="horizontal col-3">
            <LabelLeftAligned text={'Background color'} />
            <ColorSelect
              initialValue={options.current.backgroundColor}
              disabled={
                controlValues.componentsDisabled ||
                controlValues.backgroundComponentsDisabled
              }
              setColor={setBackgroundColor}
            />
          </div>
          <div className="horizontal col-3">
            <LabelLeftAligned text={'Background border color'} />
            <ColorSelect
              initialValue={options.current.backgroundBorderColor}
              disabled={
                controlValues.componentsDisabled ||
                controlValues.backgroundComponentsDisabled
              }
              setColor={setBackgroundBorderColor}
            />
          </div>
          <div className="horizontal col-3">
            <LabelLeftAligned text={'Background size'} />
            <RangeSelect
              disabled={
                controlValues.componentsDisabled ||
                controlValues.backgroundComponentsDisabled
              }
              setValue={setBackgroundSize}
            />
            <LabelLeftAligned text={'%'} />
          </div>
        </div>
      </div>
    </>
  );
}
