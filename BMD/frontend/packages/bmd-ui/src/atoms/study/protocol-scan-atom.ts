import { ProtocolItem } from "@schema/protocol/protocol-schema"
import { RESET, atomWithReset } from "jotai/utils"
import { atom } from "jotai/vanilla"
import { A, ADR, D, O, pipe } from "@mobily/ts-belt"
import { match, P } from "ts-pattern"
import { ScanItem, ScanMode, TableMovingState } from "@schema/protocol/scan-schema.ts"
import { CameraState } from "@features/image/common"
import { ImageState, ImageWindow } from "@features/image/base.ts"
import { z } from "zod"
import { ViewImageWindowAtom } from "@atoms/viewing/view-template-atoms"

export const ProtocolTypeEnum = z.enum([
  "LateralSpine",
  "RightFemur",
  "FullBody",
  "SmallAnimal",
  "Kid",
  "LeftFemur",
  "AtypicalFemurFracture",
  "LeftFemurOrthostaticSpine",
  "LeftFemurRightFemur",
  "OrthostaticSpine",
  "LeftForearm",
  "RightForearm",
  "LeftHand",
  "RightHand",
  "LeftOrthopedicHip",
  "RightOrthopedicHip",
  "LeftOrthopedicKnee",
  "RightOrthopedicKnee",
  "WaterModel",
])
export type ProtocolType = z.infer<typeof ProtocolTypeEnum>

export const ProtocolTypeZh: Record<ProtocolType, string> = {
  LateralSpine: "侧位脊柱",
  FullBody: "全身体成分析",
  SmallAnimal: "小动物",
  Kid: "儿童",
  LeftFemur: "左侧股骨",
  RightFemur: "右侧股骨",
  LeftFemurRightFemur: "双股骨",
  AtypicalFemurFracture: "非典型股骨骨折",
  LeftFemurOrthostaticSpine: "左侧股骨 + 正位脊柱",
  OrthostaticSpine: "正位脊柱",
  LeftForearm: "左前臂",
  RightForearm: "右前臂",
  LeftHand: "左手",
  RightHand: "右手",
  LeftOrthopedicHip: "左矫形髋",
  RightOrthopedicHip: "右矫形髋",
  LeftOrthopedicKnee: "左矫形膝",
  RightOrthopedicKnee: "右矫形膝",
  WaterModel: "脊柱水膜测试",
}

export const ProtocolTemplateIdMap: Record<ProtocolType, string> = {
  LateralSpine: "7d664567-957a-49e8-aecc-37017a7d15c5",
  FullBody: "b2263322-0177-44d4-951e-6607d30b96ba",
  SmallAnimal: "790f94db-9259-437c-9916-e2f89c18bdd3",
  Kid: "e1b55f84-3573-4741-92e4-5323b49fe08f",
  LeftFemur: "83855d4b-4e63-4b8c-abf7-8f44eb346e68",
  RightFemur: "cf960f5f-c2ee-43d6-9b26-16ab9fff379b",
  LeftFemurRightFemur: "ee648699-0cca-43fe-becc-a914cc695cca",
  OrthostaticSpine: "118a750d-d778-4ab2-94fc-20170598edb4",
  AtypicalFemurFracture: "4481cd22-41b0-4681-ae56-be4866367b95",
  LeftFemurOrthostaticSpine: "e22efe2d-e259-4c29-8997-16a6658ac2cb",
  LeftForearm: "9603da81-ca58-42dd-9a4c-7a5fbd0c9835",
  RightForearm: "67f06865-33c1-40df-b6ba-dc3d6e370537",
  LeftOrthopedicHip: "c86efef0-5113-43e9-9aeb-037d0e0fa424",
  RightOrthopedicHip: "c0538e67-bfde-429b-8e43-53c89c642fb8",
  LeftHand: "d06f12c9-8a78-400b-b1e4-846cc00542a3",
  RightHand: "c59e7253-ae1a-4a47-881f-f693aa0f08b2",
  LeftOrthopedicKnee: "a97dc6bb-6375-48e7-841e-cc02d3413530",
  RightOrthopedicKnee: "ac6db2ad-c2e7-400c-bcb0-17b59af553cd",
  WaterModel: "5916f432-52b5-4416-ae9a-892345c4ee3b",
}

export type ScanStatus =
  | "waiting-locating"
  // | "locating"
  // | "locating-failed"
  | "waiting-scanning"
  | "relocating"
  | "scanning"
  | "pausing"
  | "paused"
  // | "resuming"
  | "stopping"
  | "succeed"
  | "failed"

export const BedArmMovingStatusAtom = atomWithReset<TableMovingState>(
  "waiting-auto-position",
)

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
      O.getWithDefault<ScanStatus>("waiting-locating"),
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


export type ImageData = Record<
  string,
  // { bmd: ImaFgeState; composition: ImageState }
  ImageState
>

export const ImageDataAtom = atomWithReset<ImageData>(D.makeEmpty())

export const SelectedScanImageAtom = atom((get) => {
  const images = get(ImageDataAtom)
  const scanId = get(SelectedScanIdAtom)
  return images[scanId]
})

export type CameraRecord = Record<string, CameraState>

export const CameraRecordAtom = atomWithReset<CameraRecord>({})

export const scanModesAtom = atomWithReset<Record<string, ScanMode[]>>(
  D.makeEmpty()
)

export const resetScanAtom = atom(null, (get, set) => {
  set(SelectedScanIdAtom, RESET)
  set(CurrentScanIdAtom, RESET)
  set(ScanStatusAtom, RESET)
  set(ProtocolDetailsAtom, RESET)
  set(ImageDataAtom, RESET)
  set(BedArmMovingStatusAtom, RESET)
  set(scanModesAtom, RESET)
})
