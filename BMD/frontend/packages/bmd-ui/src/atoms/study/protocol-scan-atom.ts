import { ProtocolItem, scanStatus } from "@schema/protocol/protocol-scan-schema";
import { RESET, atomWithReset } from "jotai/utils";
import { atom } from "jotai/vanilla";

export const CurrentScanId = atomWithReset(null)

export const ScanStatusAtom = atom<Record<string, scanStatus>>({})

export const AllProtocolTemplateAtom = atom<ProtocolItem[]>([])

export const resetScanAtom = atom(null, (get, set) => {
  set(CurrentScanId, RESET)
});