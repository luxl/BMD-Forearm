import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"

export const CurrentAnalysisScanIdAtom = atomWithReset("")
export const CurrentAnalysisScanTypeAtom = atomWithReset("")
export const IsDrawRoiAtom = atomWithReset(false)

export const resetAnalysisAtom = atom(null, (get, set) => {
  set(CurrentAnalysisScanIdAtom, RESET),
    set(CurrentAnalysisScanTypeAtom, RESET),
    set(IsDrawRoiAtom, RESET)
})

export const CurrentMouseEmpowermentAtom =
  atomWithReset<MouseEmpowerment>("default")
