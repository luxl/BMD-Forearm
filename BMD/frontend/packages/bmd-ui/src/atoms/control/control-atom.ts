import { ControlKind } from "@schema/control/control-schema"
import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

export type ControlStatus = "acquisition" | "measure"

export type AcquisitionStatus = "monitor" | "gather" | "stopping" | "recapture" | "finished" | "default"

export const ControlStatusAtom = atom<ControlStatus>("acquisition")

export const AcquisitionStatusAtom = atom<AcquisitionStatus>("default")

// 加载监控loading
export const IsLoadingMonitorAtom = atom(false)
