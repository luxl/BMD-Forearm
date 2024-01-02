import { atom } from "jotai";
import { RESET, atomWithReset } from "jotai/utils";
import { z } from "zod";

export const SelectedPatientPageAtom = atomWithReset(1)
export const SelectedStudyPageAtom = atomWithReset(1)

export const resetScanAtom = atom(null, (get, set) => {
  set(SelectedPatientPageAtom, RESET)
  set(SelectedStudyPageAtom, RESET)

})
