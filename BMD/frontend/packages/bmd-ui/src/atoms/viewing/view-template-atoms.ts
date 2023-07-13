import { O, pipe, A, F } from "@mobily/ts-belt";
import * as uuid from "uuid";
import { atom } from "jotai/vanilla";
import { atomWithReset } from "jotai/vanilla/utils";
import { ImageWindow } from "@features/image/utils";

export type ViewTemplateType = "spect_scout" | "mpr";

export type ViewWindowKey = string;

export type InitialDirection = "X" | "Y" | "Z" | "volume";

export type ViewWindowParam = {
  key: ViewWindowKey;
  initialDirection: InitialDirection;
};

export type TemplateId = string;

export type ViewTemplate = {
  name: string;
  id: TemplateId;
  type: ViewTemplateType;
  viewWindows: ViewWindowParam[];
};

const availableViewTemplates = () => {
  const id1 = uuid.v4();
  const id2 = uuid.v4();

  return pipe(
    A.makeEmpty<ViewTemplate>(),
    A.concat<ViewTemplate>([
      {
        name: "SPECT 平片",
        id: uuid.v4(),
        type: "spect_scout",
        viewWindows: [
          {
            key: id1.concat("_x"),
            initialDirection: "X",
          },
        ],
      },
      {
        name: "MPR",
        id: uuid.v4(),
        type: "mpr",
        viewWindows: [
          { key: id2.concat("_y"), initialDirection: "Y" },
          { key: id2.concat("_x"), initialDirection: "X" },

          { key: id2.concat("_z"), initialDirection: "Z" },
          { key: id2.concat("_volume"), initialDirection: "volume" },
        ],
      },
    ]),
    F.toMutable
  );
};
export const AvailableViewTemplatesAtom = atom(availableViewTemplates());

export const AllTemplatesAtom = atom(availableViewTemplates());

export const SelectedViewTemplateAtom = atomWithReset<O.Option<TemplateId>>(
  O.None
);

export const CurrentTemplateInfoAtom = atom((get) => {
  return pipe(
    get(AllTemplatesAtom),
    A.find((p) => p.id === get(SelectedViewTemplateAtom))
  );
});

export type ViewTemplateImageData = Record<
  TemplateId,
  Record<ViewWindowKey, string[]>
>;

export const ViewTemplateImageDataAtom = atomWithReset<ViewTemplateImageData>(
  {}
);

export const SelectedViewWindows = atomWithReset<ViewWindowKey | null>(null);

export type ViewWindowWindowLevel = Record<ViewWindowKey, ImageWindow | null>;
export const ViewWindowWindowLevenAtom = atomWithReset<ViewWindowWindowLevel>(
  {}
);

export type ColorMapType = "gray" | "rainbow" | "jet" | "hotMetal";
export type ColorMap = {
  color: ColorMapType;
  opacity: number;
};
export type ViewWindowColorize = Record<ViewWindowKey, ColorMap | null>;
export const ViewWindowColorizeAtom = atomWithReset<ViewWindowColorize>({});

export type Rebuild = {
  type: "MPR" | "MIP";
  thickness: number; //厚度
  count: number; //层数
};
export type ViewWindowRebuild = Record<ViewWindowKey, Rebuild | null>;
export const ViewWindowRebuildAtom = atomWithReset<ViewWindowRebuild>({});

export const ColorMapAtom = atomWithReset<
  {
    type: ColorMapType;
    texture: WebGLTexture;
  }[]
>([]);
