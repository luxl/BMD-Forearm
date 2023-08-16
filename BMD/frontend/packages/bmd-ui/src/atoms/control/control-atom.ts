import { O } from "@mobily/ts-belt"
import { PatientStudyItem } from "@schema/patient/patient-item-schema"
import { StudyItem } from "@schema/study/study-item-schema"
import { atom } from "jotai"
import { RESET, atomWithReset } from "jotai/utils"

export type ControlStatus = "init" | "firing" | "finished"

export type SystemState = "normal" | "warning" | "error"

// 系统状态
export const SystemStateAtom = atom<SystemState>("normal")

// 质控流程
export const ControlStatusAtom = atom<ControlStatus>("init")

export type CurrentTitle =
  | "启动"
  | "机械"
  | "X射线/探测器"
  | "校准"
  | "模型"
  | "完成"

// 当前执行质控
export const CurrentControlItemAtom = atom<CurrentTitle | "">("")

export type ControlItem = {
  status: "normal" | "active" | "success" | "exception"
  title: string
  percent: number
}

export const TimerListAtom = atom<NodeJS.Timeout[]>([])

function makeDefaultControlList(): ControlItem[] {
  return [
    {
      status: "normal",
      percent: 0,
      title: "启动",
    },
    {
      status: "normal",
      percent: 0,
      title: "机械",
    },
    {
      status: "normal",
      percent: 0,
      title: "X射线/探测器",
    },
    {
      status: "normal",
      percent: 0,
      title: "校准",
    },
    {
      status: "normal",
      percent: 0,
      title: "模型",
    },
  ]
}

// 质控流程列表
export const CurrentControlListAtom = atomWithReset<ControlItem[]>(
  makeDefaultControlList(),
)

export const CurrentPatientInfoAtom = atomWithReset(
  O.makeNone<PatientStudyItem>(),
)

export const CurrentStudyInfoAtom = atomWithReset(O.makeNone<StudyItem>())

export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentControlListAtom, makeDefaultControlList()),
    set(CurrentPatientInfoAtom, RESET),
    set(CurrentStudyInfoAtom, RESET)
})
