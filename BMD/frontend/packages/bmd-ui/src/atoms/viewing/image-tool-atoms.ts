import { atom } from "jotai/vanilla";
export type ImageToolAction =
  | "reset"
  | "browser"
  | "paging"
  | "play"
  | "translate"
  | "rotate"
  | "scale"
  | "flip"
  | "set_window"
  | "mark"
  | "measure"
  | "revoke"
  | "clear";

export const CurrentToolAction = atom<ImageToolAction>("reset");

export type RoiProcess = "drawing" | "finished";
