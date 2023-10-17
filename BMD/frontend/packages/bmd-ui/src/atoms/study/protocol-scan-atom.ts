import { ProtocolItem } from "@schema/protocol/protocol-schema"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"
import { A, ADR, D, O, pipe } from "@mobily/ts-belt"
import { match, P } from "ts-pattern"
import { ScanItem } from "@schema/protocol/scan-schema.ts"
import { CameraState } from "@features/image/common"
import { ImageState } from "@features/image/base.ts"

export type ProtocolType =
  | "LateralSpine"
  | "OrthopedicKnee"
  | "RightFemur"
  | "FullBody"
  | "SmallAnimal"
  | "Forearm"
  | "Kid"
  | "LeftFemur"
  | "Hand"
  | "OrthopedicHip"
  | "OrthostaticSpine"
  | "AtypicalFemurFracture"
  | "LeftFemurOrthostaticSpine" | "LeftFemurRightFemur"

export const ProtocolTypeZh: Record<ProtocolType, string> = {
  LateralSpine: "侧位脊柱",
  OrthopedicKnee: "矫形膝",
  RightFemur: "右侧股骨",
  FullBody: "全身",
  SmallAnimal: "小动物",
  Forearm: "前臂",
  Kid: "儿童",
  LeftFemur: "左侧股骨",
  LeftFemurRightFemur: "双股骨",
  Hand: "手",
  OrthopedicHip: "矫形髋",
  OrthostaticSpine: "正位脊柱",
  AtypicalFemurFracture: "非典型股骨骨折",
  LeftFemurOrthostaticSpine: "左侧股骨 + 正位脊柱",
}

export type ScanStatus =
  | "locating"
  | "relocating"
  | "scanning"
  | "paused"
  // | "resuming"
  | "stopping"
  | "succeed"
  | "failed"

export const SelectedScanIdAtom = atomWithReset("")

export const CurrentScanIdAtom = atomWithReset("")

export const ScanStatusAtom = atomWithReset<Record<string, ScanStatus>>(
  D.makeEmpty(),
)

export const CurrentScanStatusAtom = atom(
  (get) => {
    return pipe(
      get(ScanStatusAtom),
      D.get(get(CurrentScanIdAtom)),
      O.getWithDefault<ScanStatus>("locating"),
    )
  },
  (get, set, status: ScanStatus) => {
    const scanId = get(CurrentScanIdAtom)
    const prev = get(CurrentScanStatusAtom)
    const newStatus = match([prev, status])
      .with(["relocating", "stopping"], () => {
        return "relocating" as ScanStatus
      })
      .with(
        ["relocating", "failed"],
        ["relocating", "succeed"],
        () => "relocating" as ScanStatus,
      )
      .otherwise(() => status)
    const s = pipe(get(ScanStatusAtom), D.set(scanId, newStatus))
    set(ScanStatusAtom, s)
  },
)

export const ProtocolDetailsAtom = atomWithReset<
  ADR.AsyncDataResult<ProtocolItem, Error>
>(ADR.Init)

export function getProtocolDetailFromResult(
  protocol: ADR.AsyncDataResult<ProtocolItem, Error>,
): O.Option<ProtocolItem> {
  return match(protocol)
    .with(ADR.CompleteOk(P.select()), (p) => O.makeSome(p))
    .otherwise(() => O.makeNone<ProtocolItem>())
}

export const UpdateProtocolByScanAtom = atom(
  null,
  (get, set, scanItem: ScanItem) => {
    const previousScan = pipe(
      get(ProtocolDetailsAtom),
      getProtocolDetailFromResult,
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) => s.scan.id === scanItem.id),
          O.map((s) => s.scan),
        ),
      ),
    )
    if (O.isSome(previousScan)) {
      const prev = get(ProtocolDetailsAtom)
      set(
        ProtocolDetailsAtom,
        match(prev)
          .with(ADR.CompleteOk(P.select()), (p) => {
            const newP = {
              ...p,
              scans: p.scans.map((s) =>
                s.scan.id === scanItem.id
                  ? { index: s.index, scan: scanItem }
                  : s,
              ),
            }
            return ADR.makeCompleteOk<ProtocolItem, Error>(<ProtocolItem>newP)
          })
          .otherwise(() => prev),
      )
    }
  },
)

export const updateProtocolByScanParitalAtom = atom(
  null,
  (get, set, scanId: string, scanItemPartial: Partial<ScanItem>) => {
    const previousScan = pipe(
      get(ProtocolDetailsAtom),
      getProtocolDetailFromResult,
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) => s.scan.id === scanId),
          O.map((s) => s.scan),
        ),
      ),
    )
    if (O.isSome(previousScan)) {
      const prev = get(ProtocolDetailsAtom)
      set(
        ProtocolDetailsAtom,
        match(prev)
          .with(ADR.CompleteOk(P.select()), (p) => {
            const newP = {
              ...p,
              scans: p.scans.map((s) =>
                s.scan.id === scanId
                  ? { index: s.index, scan: { ...s.scan, ...scanItemPartial } }
                  : s,
              ),
            }
            return ADR.makeCompleteOk<ProtocolItem, Error>(<ProtocolItem>newP)
          })
          .otherwise(() => prev),
      )
    }
  },
)

export const AllProtocolTemplateAtom = atom<ProtocolItem[]>([])

export const resetScanAtom = atom(null, (get, set) => {
  set(SelectedScanIdAtom, RESET)
  set(CurrentScanIdAtom, RESET)
  set(ScanStatusAtom, RESET)
  set(ProtocolDetailsAtom, RESET)
  set(ImageDataAtom, RESET)
})

export type ImageData = Record<string, ImageState>

export const ImageDataAtom = atomWithReset<ImageData>(D.makeEmpty())

export const SelectedScanImageAtom = atom((get) => {
  const images = get(ImageDataAtom)
  const scanId = get(SelectedScanIdAtom)
  return images[scanId]
})

export type CameraRecord = Record<string, CameraState>

export const CameraRecordAtom = atomWithReset<CameraRecord>({})
