import { atom } from "jotai/vanilla";
import { kmap } from "@chongming/builtins";
import { CameraState, Cameras } from "@features/image/common";

export const TileCamerasAtom = atom<Cameras>(
  kmap.Zero<string, CameraState>().zero
);
