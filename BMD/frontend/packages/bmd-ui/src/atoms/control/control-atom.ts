import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

export type ControlStatus = "init" | "firing" | "fired" | "finished"

export type SystemState = "normal" | "warning" | "error"

// 系统状态
export const SystemStateAtom = atom<SystemState>("normal")

// 质控流程
export const ControlStatusAtom = atom<ControlStatus>("init")

export type CurrentTitle =
  | "start"
  | "mechanical"
  | "X-ray/detector"
  | "calibration"
  | "model"
  | "completed"

// 当前执行质控
export const CurrentControlItemAtom = atom<CurrentTitle | "">("")

export type ControlItem = {
  status: "normal" | "active" | "success" | "exception"
  title: string
  percent: number
  controlStatus: CurrentTitle
}

export const TimerListAtom = atom<NodeJS.Timeout[]>([])

function makeDefaultControlList(): ControlItem[] {
  return [
    {
      status: "normal",
      percent: 0,
      title: "启动",
      controlStatus: "start"
    },
    {
      status: "normal",
      percent: 0,
      title: "机械",
      controlStatus: "mechanical"
    },
    {
      status: "normal",
      percent: 0,
      title: "X射线/探测器",
      controlStatus: "X-ray/detector"
    },
    {
      status: "normal",
      percent: 0,
      title: "校准",
      controlStatus: "calibration"
    },
    {
      status: "normal",
      percent: 0,
      title: "模型",
      controlStatus: "model",
    },
  ]
}

// 质控流程列表
export const CurrentControlListAtom = atomWithReset<ControlItem[]>(
  makeDefaultControlList(),
)


export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentControlListAtom, makeDefaultControlList())
})
