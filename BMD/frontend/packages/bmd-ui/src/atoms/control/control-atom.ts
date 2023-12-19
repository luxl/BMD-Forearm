import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

export type ControlStatus = "acquisition" | "measure"

export type AcquisitionStatus = "monitor" | "gather" | "stopping" | "finished" | "default"

export const ControlStatusAtom = atom<ControlStatus>("acquisition")

export const AcquisitionStatusAtom = atom<AcquisitionStatus>("default")