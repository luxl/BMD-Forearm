import {
  CurrentScanIdAtom,
  ProtocolType,
} from "@atoms/study/protocol-scan-atom"
import { BMDAnalysisDataType } from "@features/analysis/bone-density-analysis"
import { ImageWindow, UndoRedoState } from "@features/image/base"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment"
import { D, F, O, pipe } from "@mobily/ts-belt"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import { ImageMask, ImageRoi } from "@schema/analysis/analysis-roi-schema"
import {
  AnalysisState,
  FollowUpComparisonHistoryType,
} from "@schema/analysis/analysis-state-schema"
import { PatientStudyItem } from "@schema/patient/patient-item-schema"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"
import { date, z } from "zod"
import { ProtocolItem } from "@schema/protocol/protocol-schema.ts"
import { Function } from "@schema/system/system-schema"
import { CheckboxValueType } from "antd/es/checkbox/Group"
import {
  ColorMap,
  ViewImageWindowAtom,
  ViewWindowColorizeAtom,
} from "@atoms/viewing/view-template-atoms"
import { match } from "ts-pattern"

export const CurrentProtocolDetailAtom = atomWithReset<ProtocolItem | null>(
  null,
)

export const CurrentAnalysisScanIdAtom = atomWithReset<string>("")
export const CurrentAnalysisScanTypeAtom = atomWithReset<ProtocolType | "">("")
// 勾画roi的时候显示历史影像和成分分布
export const IsDrawRoiAtom = atomWithReset(false)
// 点击完成提交roi
// export const IsClickFinishedAtom = atomWithReset(false)

export const currentTileWindowAtom = atom(
  (get) => {
    const id = get(CurrentAnalysisScanIdAtom)
    const windows = get(ViewImageWindowAtom)
    const r = (windows[id] ? windows[id] : { min: 0, max: 2 }) as ImageWindow
    return r
  },
  (get, set, f: (w: ImageWindow) => ImageWindow) => {
    const w = get(currentTileWindowAtom)
    const id = get(CurrentAnalysisScanIdAtom)
    const windows = get(ViewImageWindowAtom)
    const r = f(w)
    set(ViewImageWindowAtom, { ...windows, [id]: r })
  },
)
export const currentViewColorAtom = atom(
  (get) => {
    const id = get(CurrentAnalysisScanIdAtom)
    const colors = get(ViewWindowColorizeAtom)
    const r = (
      colors[id]
        ? colors[id]
        : { color: "gray", opacity: 1, brightness: 0, contrast: 1 }
    ) as ColorMap
    return r
  },
  (get, set, f: (c: ColorMap) => ColorMap) => {
    const c = get(currentViewColorAtom)
    const id = get(CurrentAnalysisScanIdAtom)
    const colors = get(ViewWindowColorizeAtom)
    const r = f(c)
    set(ViewWindowColorizeAtom, { ...colors, [id]: r })
  },
)

export const CurrentMouseEmpowermentAtom =
  atomWithReset<MouseEmpowerment>("default")
export const CurrentZone = atomWithReset("")

export const BrushSizeAtom = atomWithReset(25)

export const UndoRedoAtom = atomWithReset<{
  state: UndoRedoState
  version: number
}>({ state: "none", version: 0 })

export type ValueState = "init" | "changed" | "updated" | "saved"

export const RoiAtom = atom<
  Record<string, { ImageRoi: ImageRoi; EditState: ValueState }>
>(D.makeEmpty<Record<string, { ImageRoi: ImageRoi; EditState: ValueState }>>())
export const MaskAtom = atom<
  Record<string, { ImageMask: ImageMask; EditState: ValueState }>
>(
  D.makeEmpty<
    Record<string, { ImageMask: ImageMask; EditState: ValueState }>
  >(),
)
export const AnalysisResultAtom = atom<Record<string, AnalysisResult>>({})
export const IgnoredSpinesAtom = atom<CheckboxValueType[]>([])

// scan roi-result
export const ScanAnalysisResultAtom = atomWithReset<
  Record<string, AnalysisState>
>(D.makeEmpty())

export const CurrentRoiAtom = atom(
  (get) => {
    return pipe(get(RoiAtom), D.get(get(CurrentAnalysisScanIdAtom)))
  },
  (
    get,
    set,
    data: (
      prev: { ImageRoi: ImageRoi; EditState: ValueState } | undefined | null,
    ) =>
      | {
        ImageRoi: ImageRoi
        EditState: ValueState
      }
      | undefined
      | null,
  ) => {
    const id = get(CurrentAnalysisScanIdAtom)
    const v = get(CurrentRoiAtom)
    set(RoiAtom, (r) => pipe(r, D.set(id, data(v))))
  },
)

export const CurrentMaskAtom = atom(
  (get) => {
    return pipe(get(MaskAtom), D.get(get(CurrentAnalysisScanIdAtom)))
  },
  (get, set, maskArray: Int16Array) => {
    if (get(CurrentAnalysisScanIdAtom) === "") {
      return
    }
    const prev = get(CurrentMaskAtom)
    pipe(
      prev,
      O.match((v) => {
        const newMask = {
          ImageMask: { ...v.ImageMask, Data: Array.from(maskArray) },
          EditState: "changed",
        }
        set(MaskAtom, (p) =>
          pipe(p, D.set(get(CurrentAnalysisScanIdAtom), newMask)),
        )
      }, F.ignore),
    )
  },
)

export const SetCurrentMaskStateAtom = atom(
  null,
  (get, set, state: ValueState) => {
    const id = get(CurrentAnalysisScanIdAtom)
    const m = get(CurrentMaskAtom)
    if (id === "" || !m) {
      return
    }
    set(MaskAtom, (p) =>
      pipe(p, D.set(id, { ...get(CurrentMaskAtom), EditState: state })),
    )
  },
)

export const TileMaskAtom = atom(
  (get) => {
    return pipe(
      get(CurrentMaskAtom),
      O.map((v) => {
        return Int16Array.from(v.ImageMask.Data)
      }),
      O.getWithDefault(new Int16Array()),
    )
  },
  (get, set, data: Int16Array | ((prev: Int16Array) => Int16Array)) => {
    const x = O.toUndefined(get(CurrentMaskAtom))
    if (x) {
      set(
        CurrentMaskAtom,
        typeof data === "function"
          ? data(Int16Array.from(x.ImageMask.Data))
          : data,
      )
    }
  },
)

export const CurrentAysStateAtom = atom((get) => {
  return pipe(
    get(ScanAnalysisResultAtom),
    D.get(get(CurrentAnalysisScanIdAtom)),
  )
})

export const selectedRowDataAtom = atomWithReset<BMDAnalysisDataType>(
  D.makeEmpty(),
)
export const currentAnalysisPatientAtom = atomWithReset<PatientStudyItem>(
  D.makeEmpty(),
)

export const FollowUpComparisonDataAtom =
  atom<FollowUpComparisonHistoryType | null>(null)

export const TestAtom = atom(1)

export const SettingFunctionAtom = atomWithReset<Function>(D.makeEmpty())

export const resetAnalysisAtom = atom(null, (get, set) => {
  set(CurrentAnalysisScanIdAtom, RESET)
  set(CurrentAnalysisScanTypeAtom, RESET)
  set(IsDrawRoiAtom, RESET)
  set(ScanAnalysisResultAtom, {})
  set(MaskAtom, {})
  set(RoiAtom, D.makeEmpty())
  set(selectedRowDataAtom, RESET)
  set(currentAnalysisPatientAtom, RESET)
  set(SettingFunctionAtom, RESET)
  set(CurrentMouseEmpowermentAtom, RESET)
})

// 随访影像中的选中Id
export const HistorySelectedStudyScanIdAtom = atom("")
export const showBoneEdgeAtom = atom(true)

// 记住当前男女，年龄
export const CurrentAgeAtom = atom(0)
export const CurrentSexAtom = atom<"Male" | "Female" | "Other">("Male")

// 数值处理
export const Numerical = (val: null | undefined | string | number, bit = 3, elseReplace = "-", unit?: string) => {
  if (val === 0) {
    return 0 + (unit ? unit : "")
  } else if (val) {
    const v = typeof val === "string" ? Number(parseFloat(val)) : val
    const num = match(bit)
      .with(0, () => 1)
      .with(1, () => 10)
      .with(2, () => 100)
      .otherwise(() => 1000)
    const result = Math.sign(v as number) > 0 ?
      Math.floor(v as number * num) / num
      :
      -Math.floor(Math.abs(v as number) * num) / num

    return result ? result.toFixed(bit) + (unit ? unit : "") : elseReplace
  } else {
    return elseReplace
  }
}
