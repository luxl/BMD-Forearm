import { QaType } from "@schema/control/qa-schema"
import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

// 当前质控
export const CurrentQaTypeAtom = atom<QaType | "">("")

// 当前质控执行状态
export type QaStatus = "gather" | "measure" | "default" | "monitor" | "acquisition" | "recapture"
export const QaStatusAtom = atom<QaStatus>("default")

export const IsLoadingMonitorAtom = atom(false)

export const AcquisitionStatusAtom = atom<"gather" | "stopping" | "acquisition" | "monitor" | "default" | "recapture" | "finished" | "">("")


