import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

export type ControlStatus = "acquisition" | "measure"

export type AcquisitionStatus = "monitor" | "gather" | "stopping" | "succeed" | "failed"
