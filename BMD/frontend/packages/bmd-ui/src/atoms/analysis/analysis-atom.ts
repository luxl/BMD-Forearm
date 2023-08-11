import { UndoRedoStaete } from "@features/image/base"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { ImageMask } from "@schema/analysis/analysis-roi-schema"
import { AnalysisState, ShitImageRoi, ShitResult } from "@schema/analysis/analysis-state-schema"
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


// scanId对应状态
export const ScanIdAndStatusAtom = atomWithReset<{ scanId: string, status: string } | null>(null)

// scanId对应analysisId
export const ScanIdAndAnalysisIdAtom = atomWithReset<{ scanId: string, analysisId: string } | null>(null)

// scanId对应roi  result
export const ScanIdAndResultAtom = atomWithReset<AnalysisState | null>(null)

export const resetAnalysisFullAtom = atom(null, (get, set) => {
  set(ScanIdAndStatusAtom, RESET),
    set(ScanIdAndAnalysisIdAtom, RESET),
    set(ScanIdAndResultAtom, RESET)
})