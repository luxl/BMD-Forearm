import {
  SelectedViewTemplateAtom,
  SelectedViewWindows,
  ViewTemplateImageDataAtom,
  ViewWindowColorizeAtom,
  ViewWindowRebuildAtom,
  ViewWindowWindowLevenAtom,
} from "@atoms/viewing/view-template-atoms";
import { ImageState } from "@features/image/tile";
import { A, D, F, O, pipe } from "@mobily/ts-belt";
import { atom } from "jotai/vanilla";
import { RESET, atomWithReset } from "jotai/vanilla/utils";

export type ImageData = Record<string, ImageState>;

export const ImageDataAtom = atomWithReset<ImageData>({});

export const SelectedTileImageIds = atom((get) => {
  const selectedTemplateId = get(SelectedViewTemplateAtom);
  const selectedTileId = O.fromNullable(get(SelectedViewWindows));
  const images = get(ImageDataAtom);
  const templateImageData = get(ViewTemplateImageDataAtom);

  return pipe(
    selectedTemplateId,
    O.zip(selectedTileId),
    O.flatMap(([templateId, tileId]) =>
      pipe(templateImageData, D.get(templateId), O.flatMap(D.get(tileId)))
    ),
    O.getWithDefault<string[]>([])
  );
});

export const SelectedTileImages = atom((get) => {
  const images = get(ImageDataAtom);

  return pipe(
    get(SelectedTileImageIds),
    A.map((id) => images[id]),
    A.filter((img) => img !== null && img !== undefined),
    A.map((x) => x as NonNullable<ImageState>),
    F.toMutable
  );
});

export const ResetAtoms = atom(null, (get, set) => {
  set(ImageDataAtom, RESET);
  set(ImageDataAtom, RESET);
  set(SelectedViewTemplateAtom, RESET);
  set(ViewTemplateImageDataAtom, RESET);
  set(SelectedViewWindows, RESET);
  set(ViewWindowWindowLevenAtom, RESET);
  set(ViewWindowColorizeAtom, RESET);
  set(ViewWindowRebuildAtom, RESET);
});
