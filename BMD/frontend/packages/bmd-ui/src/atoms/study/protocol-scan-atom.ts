import { ProtocolItem, scanStatus } from "@schema/protocol/protocol-schema";
import { RESET, atomWithReset } from "jotai/utils";
import { atom } from "jotai/vanilla";
import {A, ADR, D, O, pipe} from "@mobily/ts-belt";
import {match, P} from "ts-pattern";
import {useAtom} from "jotai/react";
import {ScanItem} from "@schema/protocol/scan-schema.ts";

export type ScanStatus =
  | "locating"
  | "scanning"
  | "paused"
  // | "resuming"
  | "stopping"
  | "succeed"
  | "failed"

export const SelectedScanIdAtom = atomWithReset("")

export const CurrentScanIdAtom = atomWithReset("")

export const ScanStatusAtom = atomWithReset<Record<string, ScanStatus>>(D.makeEmpty())

export const CurrentScanStatusAtom = atom(get => {
  return pipe(
    get(ScanStatusAtom),
    D.get(get(CurrentScanIdAtom)),
    O.getWithDefault<ScanStatus>("locating")
  )
}, (get, set, status: ScanStatus) => {
  const scanId = get(CurrentScanIdAtom)
  const s = pipe(
    get(ScanStatusAtom),
    D.set(scanId, status)
  )
  set(ScanStatusAtom, s)
})

export const ProtocolDetailsAtom = atomWithReset<ADR.AsyncDataResult<ProtocolItem, Error>>(ADR.Init)

export function getProtocolDetailFromResult(protocol: ADR.AsyncDataResult<ProtocolItem, Error>): O.Option<ProtocolItem> {
  return match(protocol)
    .with(ADR.CompleteOk(P.select()), p => O.makeSome(p))
    .otherwise(() => O.makeNone<ProtocolItem>())
}

export const UpdateProtocolByScanAtom = atom(null,
  (get, set, scanItem: ScanItem) => {
    const previousScan = pipe(
      get(ProtocolDetailsAtom),
      getProtocolDetailFromResult,
      O.flatMap(p => pipe(
        p.scans,
        A.find(s => s.scan.id === scanItem.id),
        O.map(s => s.scan)
      ))
    )
    if (O.isSome(previousScan)) {
      const prev = get(ProtocolDetailsAtom)
      set(ProtocolDetailsAtom, match(prev)
        .with(ADR.CompleteOk(P.select()), p => {
          const newP = {
            ...p,
            scans: p.scans.map(s => s.scan.id === scanItem.id ? ({index: s.index, scan: scanItem}) : s)
          }
          return ADR.makeCompleteOk<ProtocolItem, Error>(<ProtocolItem>newP)
        })
        .otherwise(() => prev)
      )
    }
  })

export const AllProtocolTemplateAtom = atom<ProtocolItem[]>([])

export const resetScanAtom = atom(null, (get, set) => {
  set(CurrentScanIdAtom, RESET)
  set(ScanStatusAtom, RESET)
  set(ProtocolDetailsAtom, RESET)
});