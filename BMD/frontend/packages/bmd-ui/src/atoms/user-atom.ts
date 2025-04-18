import { RESET, atomWithReset, atomWithStorage } from "jotai/utils";
import { atom } from "jotai";
import { OperatorItem } from "@schema/operator/operator-schema";
import { DateTime } from "luxon";

export const OperatorAtom = atomWithStorage<{ id: string, name: string } | null>("operator", null)
export const OperatorListAtom = atom<OperatorItem[]>([])
export const IsMachineConnectAtom = atom(false)
export const IsMachineResetAtom = atom(true)
export const IsLoginAtom = atomWithStorage("login", false)
export const PwdUpdatedAtAtom = atomWithStorage<DateTime | null>("pwdUpdatedAt", null)
export const ChangeUserAtom = atom(0)
