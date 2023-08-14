import { UndoRedoStaete } from "@features/image/base"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { AnalysisState } from "@schema/analysis/analysis-state-schema"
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

export const BrushSizeAtom = atomWithReset(20)

export const UndoRedoAtom = atomWithReset<{
  state: UndoRedoStaete
  version: number
}>({ state: "none", version: 0 })


// scanId 状态
export const ScanIdAndStatusAtom = atomWithReset<{
  scanId: string,
  status: string,
  analysisId: string
} | null>(null)

// scanId roi-result
export const ScanIdAndResultAtom = atomWithReset<AnalysisState | null>(null)

export const resetAnalysisFullAtom = atom(null, (get, set) => {
  set(ScanIdAndStatusAtom, RESET),
    set(ScanIdAndResultAtom, RESET)
})