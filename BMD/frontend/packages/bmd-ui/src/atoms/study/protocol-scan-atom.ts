import { ProtocolItem, scanStatus } from "@schema/protocol/protocol-schema";
import { RESET, atomWithReset } from "jotai/utils";
import { atom } from "jotai/vanilla";

export const CurrentScanIdAtom = atomWithReset("")

export const ScanStatusAtom = atomWithReset<Record<string, scanStatus>>({})

export const AllProtocolTemplateAtom = atom<ProtocolItem[]>([])

export const resetScanAtom = atom(null, (get, set) => {
  set(CurrentScanIdAtom, RESET),
    set(ScanStatusAtom, RESET)
});