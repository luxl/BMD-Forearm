import { D } from "@mobily/ts-belt"
import { LastQaResult } from "@schema/control/forearm-qa-schema"
import { QaType } from "@schema/control/qa-schema"
import { vec2 } from "gl-matrix"
import { atom } from "jotai"

// 当前质控
export const CurrentQaTypeAtom = atom<QaType | "">("")

// 当前质控执行状态
export type QaStatus = "acquisition" | "measure"
export const QaStatusAtom = atom<QaStatus>("acquisition")

export const IsConnectedMonitorAtom = atom(true)

export type AcquisitionStatus =
  | "monitor"
  | "gather"
  | "stopping"
  | "recapture"
  | "finished"
  | "default"

export const AcquisitionStatusAtom = atom<AcquisitionStatus>("default")

//监控stream
export const MediaStreamAtom = atom<MediaStream | null>(null)

// 最后一次质控结果
export const QaLastResultAtom = atom<LastQaResult | null>(null)

export const QaCurrentPointAtom = atom<{ position: vec2; value: number }>({
  position: vec2.fromValues(153, 538),
  value: 2.78,
})
