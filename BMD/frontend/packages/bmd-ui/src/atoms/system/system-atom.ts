import { atom } from "jotai";
import { RESET, atomWithReset } from "jotai/utils";

export type SystemType = "add-admin" | "add-operate" | "operate-list" | ""

export const SelectedSystemTypeAtom = atomWithReset<SystemType>("add-admin")

export const resetValveAtom = atom(null, (_, set) => {
  set(SelectedSystemTypeAtom, RESET)
})