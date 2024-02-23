import { D } from "@mobily/ts-belt"
import { QaType } from "@schema/control/qa-schema"
import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

// 当前质控
export const CurrentQaTypeAtom = atom<QaType | "">("")

// 当前质控执行状态
export type QaStatus = "acquisition" | "measure"
export const QaStatusAtom = atom<QaStatus>("acquisition")

export const IsLoadingMonitorAtom = atom(false)

export type AcquisitionStatus = "monitor" | "gather" | "stopping" | "recapture" | "finished" | "default"

export const AcquisitionStatusAtom = atom<AcquisitionStatus>("default")

//监控stream
export const MediaStreamAtom = atom<MediaStream | null>(null)


