import { RESET, atomWithReset, atomWithStorage } from "jotai/utils";
import { atom } from "jotai";
import { OperatorItem } from "@schema/operator/operator-schema";

export const OperatorAtom = atomWithReset<{ id: string, name: string } | null>(null)
export const OperatorListAtom = atom<OperatorItem[]>([])
export const IsMachineConnectAtom = atom(false)
export const IsLoginAtom = atomWithStorage("login", false)

export const resetOperatorAtom = atom(null, (get, set) => {
  set(OperatorAtom, RESET)
})