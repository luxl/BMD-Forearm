import { atom, } from "jotai"
import { RESET, atomWithReset } from "jotai/utils";

export type ControlStatus = "init" | "firing" | "finished"

export const ControlStatusAtom = atom<ControlStatus>("init")

export type CurrentTitle = "启动" | "机械" | "X射线/探测器" | "校准" | "模型" | "完成"

export const CurrentControlItemAtom = atom<CurrentTitle | "">("")

export type ControlItem = {
  status: "normal" | "active" | "success" | "exception",
  title: string
  percent: number
}

export const TimerListAtom = atom<NodeJS.Timer[]>([])

function makeDefaultControlList(): ControlItem[] {
  return [
    {
      status: "normal",
      percent: 0,
      title: "启动"
    },
    {
      status: "normal",
      percent: 0,
      title: "机械"
    },
    {
      status: "normal",
      percent: 0,
      title: "X射线/探测器"
    },
    {
      status: "normal",
      percent: 0,
      title: "校准"
    },
    {
      status: "normal",
      percent: 0,
      title: "模型"
    },
  ]
}

export const CurrentControlListAtom = atomWithReset<ControlItem[]>(makeDefaultControlList())

export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentControlListAtom, makeDefaultControlList())
})
