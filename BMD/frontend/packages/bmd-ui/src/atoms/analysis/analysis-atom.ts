import { UndoRedoStaete } from "@features/image/base"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { D } from "@mobily/ts-belt"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import { ImageMask, ImageRoi } from "@schema/analysis/analysis-roi-schema"
import { AnalysisState } from "@schema/analysis/analysis-state-schema"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"

export const CurrentAnalysisScanIdAtom = atomWithReset("")
export const CurrentAnalysisScanTypeAtom = atomWithReset("")
export const IsDrawRoiAtom = atomWithReset(false)

export const CurrentMouseEmpowermentAtom =
  atomWithReset<MouseEmpowerment>("default")

export const BrushSizeAtom = atomWithReset(20)

export const UndoRedoAtom = atomWithReset<{
  state: UndoRedoStaete
  version: number
}>({ state: "none", version: 0 })


export const RoiAtom = atom<Record<string, ImageRoi>>({})
export const MaskAtom = atom<Record<string, ImageMask>>({})
export const ResultAtom = atom<Record<string, AnalysisResult>>({})

// scan roi-result
export const ScanAnalysisResultAtom = atomWithReset<Record<string, AnalysisState>>(D.makeEmpty())

export const resetAnalysisAtom = atom(null, (get, set) => {
  set(CurrentAnalysisScanIdAtom, RESET)
  set(CurrentAnalysisScanTypeAtom, RESET)
  set(IsDrawRoiAtom, RESET)
  set(ScanAnalysisResultAtom, {})
})
