import { D } from "@mobily/ts-belt";
import { ActivationStatus } from "@schema/maintenance/maintenance-schema";
import { atom } from "jotai"

export const ActivationStatusAtom = atom<ActivationStatus>(D.makeEmpty())