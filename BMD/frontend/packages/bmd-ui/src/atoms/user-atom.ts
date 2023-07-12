import { RESET, atomWithReset } from "jotai/utils";
import { atom } from "jotai";

export const OperatorAtom = atomWithReset<{ id: string, name: string } | null>(null)

export const resetOperatorAtom = atom(null, (get, set) => {
  set(OperatorAtom, RESET)
})