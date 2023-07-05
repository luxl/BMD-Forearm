import { RESET, atomWithReset } from "jotai/utils";
import { atom } from "jotai/vanilla";

export const CurrentScanIdAtom = atomWithReset("")
export const IsDrawRoiAtom = atomWithReset(false)

export const resetAnalysisAtom = atom(null, (get, set) => {
  set(CurrentScanIdAtom, RESET),
    set(IsDrawRoiAtom, RESET)
})