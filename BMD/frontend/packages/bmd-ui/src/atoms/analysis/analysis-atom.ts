import {
  CurrentScanIdAtom,
  ProtocolType,
} from "@atoms/study/protocol-scan-atom"
import { UndoRedoState } from "@features/image/base"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { D, O, pipe } from "@mobily/ts-belt"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import { ImageMask, ImageRoi } from "@schema/analysis/analysis-roi-schema"
import { AnalysisState } from "@schema/analysis/analysis-state-schema"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"
import { z } from "zod"

export const CurrentAnalysisScanIdAtom = atomWithReset("")
export const CurrentAnalysisScanTypeAtom = atomWithReset<ProtocolType | "">("")
// 勾画roi的时候显示历史影像和成分分布
export const IsDrawRoiAtom = atomWithReset(false)
// 点击完成提交roi
// export const IsClickFinishedAtom = atomWithReset(false)

export const CurrentMouseEmpowermentAtom =
  atomWithReset<MouseEmpowerment>("default")

export const BrushSizeAtom = atomWithReset(20)

export const UndoRedoAtom = atomWithReset<{
  state: UndoRedoState
  version: number
}>({ state: "none", version: 0 })

export type ValueState = "init" | "changed"

export const RoiAtom = atom<
  Record<string, { ImageRoi: ImageRoi; EditState: ValueState }>
>({})
export const MaskAtom = atom<
  Record<string, { ImageMask: ImageMask; EditState: ValueState }>
>({})
export const ResultAtom = atom<Record<string, AnalysisResult>>({})

// scan roi-result
export const ScanAnalysisResultAtom = atomWithReset<
  Record<string, AnalysisState>
>(D.makeEmpty())

export const CurrentRoiAtom = atom((get) => {
  return pipe(get(RoiAtom), D.get(get(CurrentScanIdAtom)))
})

export const CurrentMaskAtom = atom((get) => {
  return pipe(get(MaskAtom), D.get(get(CurrentScanIdAtom)))
})

export const CurrentAysStateAtom = atom((get) => {
  return pipe(
    get(ScanAnalysisResultAtom),
    D.get(get(CurrentAnalysisScanIdAtom)),
  )
})

export const resetAnalysisAtom = atom(null, (get, set) => {
  set(CurrentAnalysisScanIdAtom, RESET)
  set(CurrentAnalysisScanTypeAtom, RESET)
  set(IsDrawRoiAtom, RESET)
  set(ScanAnalysisResultAtom, {})
})

export type AnalysisRiskFactorType =
  | "Drink"
  | "FamilyHistory"
  | "Glucocorticoids"
  | "HistoryOfFractures"
  | "Osteoporosis"
  | "RheumatoidArthritis"
  | "Smoke"

export const AnalysisRiskFactorTypeMapZh: Record<
  AnalysisRiskFactorType,
  string
> = {
  Drink: "饮酒(每日三个单位以上)",
  FamilyHistory: "家族史(父母关节骨折)",
  Glucocorticoids: "糖皮质激素使用史(长期)",
  HistoryOfFractures: "骨折史（成人）",
  Osteoporosis: "继发性骨质疏松症",
  RheumatoidArthritis: "类风湿性关节炎",
  Smoke: "吸烟者（目前吸烟者）",
}
