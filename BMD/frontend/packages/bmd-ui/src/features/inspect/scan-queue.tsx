import { protocolApiClient } from "@api/protocol-api.ts"
import { scanApiClient } from "@api/scan-api"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import RightHandIcon from "@assets/icons/body-parts/RightHand.svg"
import RightOrthopedicHipIcon from "@assets/icons/body-parts/RightOrthopedicHip.svg"
import RightOrthopedicKneeIcon from "@assets/icons/body-parts/RightOrthopedicKnee.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"
import PendingIcon from "@assets/icons/inspect/pending.svg"
import PositionIcon from "@assets/icons/inspect/scan-flow-position.svg"
import ScanIcon from "@assets/icons/inspect/scan-flow-scan.svg"
import SuccessIcon from "@assets/icons/inspect/success.svg"
import {
  CurrentScanIdAtom,
  ProtocolDetailsAtom,
  ProtocolType,
  ScanStatus,
  ScanStatusAtom,
  SelectedScanIdAtom,
  UpdateProtocolByScanAtom,
  getProtocolDetailFromResult,
  scanModesAtom,
} from "@atoms/study/protocol-scan-atom.ts"
import { A, AD, ADR, AR, D, F, O, pipe } from "@mobily/ts-belt"
import style from "@styles/features/inspect/step-line.module.scss"
import { Empty, message } from "antd"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useSetAtom } from "jotai"
import { useAtom } from "jotai/react"
import { FC, useEffect, useRef, useState } from "react"
import { P, match } from "ts-pattern"

export type ScanQueueItem = {
  scanId: string
  title: string
  type: string
}

// 扫描队列
export const ScanQueue: FC<{
  protocolId: string
}> = ({ protocolId }) => {
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom)
  const [allScanStatus, setAllScanStatus] = useAtom(ScanStatusAtom)
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [protocolDetailsInit, setProtocolDetailInit] = useState(false)
  const setCurrentScanId = useSetAtom(CurrentScanIdAtom)
  const divRef = useRef<HTMLDivElement | null>(null)
  const [scanModes, setScanModes] = useAtom(scanModesAtom)
  const updateProtocolByScan = useSetAtom(UpdateProtocolByScanAtom)

  useEffect(() => {
    setProtocolDetails(ADR.makeLoading)
    const q = AR.make(
      protocolApiClient.getProtocolDetail({ params: { id: protocolId } }),
    )
    q.then((r) => {
      setProtocolDetails(AD.Complete(r))
    })
  }, [protocolId])

  const scan = pipe(
    getProtocolDetailFromResult(protocolDetails),
    O.flatMap((p) =>
      pipe(
        p.scans,
        A.find((s) => s.scan.id === selectedScanId),
        O.map((s) => s.scan),
      ),
    ),
  )

  useEffect(() => {
    if (!selectedScanId) return
    const getScanModes = async () => {
      return await scanApiClient.getScanMode({
        params: { scanId: selectedScanId },
      })
    }
    getScanModes()
      .then((data) => {
        setScanModes(D.set(selectedScanId, data))
        pipe(
          scan,
          O.match((s) => {
            const defaults = pipe(
              data,
              O.flatMap((s) =>
                s.length > 1 ? s.filter((v) => v.name === "Normal") : s,
              ),
              O.flatMap(A.head),
            )
            s.scanMode = pipe(
              O.fromNullable(s.scanMode),
              O.getWithDefault(O.toNullable(defaults)),
            )
            match(s.scanType)
              .with("SmallAnimal", () => {
                match(s.scanMode?.name)
                  .with("Thin", () => {
                    s.scanLengthMm = 75.8
                    s.scanWidthMm = 25.0
                  })
                  .with("Normal", () => {
                    s.scanLengthMm = 101.1
                    s.scanWidthMm = 40.0
                  })
                  .with("Fat", () => {
                    s.scanLengthMm = 184.7
                    s.scanWidthMm = 65.3
                  })
                  .otherwise(() => "")
              })
              .otherwise(() => {})
            if (deepEqual(s, protocolDetails)) return
            updateProtocolByScan(s)
            console.log(s)
          }, F.ignore),
        )
      })
      .catch((err) => console.log(err.message))
  }, [selectedScanId, scan])

  // init scan status
  useEffect(() => {
    // if param is already init, do not change status anymore
    if (protocolDetailsInit) {
      return
    }

    match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), (p) => {
        const scanStatusArray = pipe(
          p.scans,
          A.map((s) => [s.scan.id, "locating"] as [string, ScanStatus]),
        )
        const status = pipe(scanStatusArray, D.fromPairs)
        setAllScanStatus(status)
        setProtocolDetailInit(true)
        // set the entry current-scan-id and select-scan-id, they are the same at the beginning
        const firstNotStartOrScanningId = pipe(
          scanStatusArray,
          A.find((s) => s[1] === "locating"),
          O.getWithDefault<[string, ScanStatus]>(["", "locating"]),
          (p) => p[0],
        )
        setCurrentScanId(firstNotStartOrScanningId)
        setSelectedScanId(firstNotStartOrScanningId)
      })
      .otherwise(() => {})
  }, [protocolDetails, protocolDetailsInit, setAllScanStatus])

  const scanItems = match(protocolDetails)
    .with(ADR.CompleteOk(P.select()), (p) => {
      return p.scans
        .sort((a, b) => a.index - b.index) // make sure the order is right
        .map((s) => ({
          scanId: s.scan.id,
          title: s.scan.name ? s.scan.name : "未命名扫描名称",
          type: s.scan.scanType ? s.scan.scanType : "unknown",
        }))
    })
    .with(ADR.CompleteError(P.select()), (e) => {
      // message.error("获取扫描信息失败")
      return A.makeEmpty<ScanQueueItem>()
    })
    .otherwise(() => A.makeEmpty<ScanQueueItem>())

  useEffect(() => {
    match(protocolDetails)
      .with(ADR.CompleteError(P.select()), (e) => {
        message.error("获取扫描信息失败")
        console.error("error when get protocol-details", e)
      })
      .otherwise(F.ignore)
  }, [protocolDetails])

  useEffect(() => {
    let index = pipe(
      scanItems,
      A.flatMap((s) => s.scanId),
      (s) =>
        s.map((v, k) => {
          if (v === selectedScanId) {
            return k
          } else {
            return null
          }
        }),
      A.filter((s) => s !== null),
      A.head,
      F.toMutable,
    )
    let top = 135 * (index || 0)
    if (!divRef.current) return
    divRef.current.scrollTo({ top: top, behavior: "smooth" })
  }, [scanItems, selectedScanId])

  return (
    <div
      ref={divRef}
      style={{
        height: "260px",
        overflowY: "scroll",
      }}
      className={csn(
        scanItems.length === 0 ? "hidden" : "",
        style.main,
        "step",
      )}
    >
      {scanItems.map((v, i) => {
        return (
          <div
            className={csn(
              style.item,
              "step-item",
              selectedScanId === v.scanId ? style.active : "",
            )}
            key={i}
            onClick={() => setSelectedScanId(v.scanId)}
          >
            <div className={csn(style.icon, "step-icon")}>
              {match(v.type)
                .with("LeftFemur", () => <LeftFemurIcon />)
                .with("RightFemur", () => <RightFemurIcon />)
                .with("LateralSpine", () => <LateralSpineIcon />)
                .with("FullBody", () => <FullBodyIcon />)
                .with("SmallAnimal", () => <SmallAnimalIcon />)
                .with("LeftForearm", () => <ForearmIcon />)
                .with("RightForearm", () => <ForearmIcon />)
                .with("LeftHand", () => <HandIcon />)
                .with("RightHand", () => <RightHandIcon />)
                .with("LeftOrthopedicHip", () => <OrthopedicHipIcon />)
                .with("RightOrthopedicHip", () => <RightOrthopedicHipIcon />)
                .with("LeftOrthopedicKnee", () => <OrthopedicKneeIcon />)
                .with("RightOrthopedicKnee", () => <RightOrthopedicKneeIcon />)
                .with("OrthostaticSpine", () => <OrthostaticSpineIcon />)
                .with("WaterModel", () => <OrthostaticSpineIcon />)
                .with("AtypicalFemurFracture", () => (
                  <AtypicalFemurFractureIcon />
                ))
                .with("LeftFemurOrthostaticSpine", () => <LeftFemurIcon />)
                .otherwise(() => (
                  <LeftFemurIcon />
                ))}
            </div>
            <div className={csn(style.title, style.line, "flex a-center")}>
              <div className={style.titleDesc}>{v.title}</div>
              {pipe(
                allScanStatus,
                D.get(v.scanId),
                O.map((status) =>
                  match(status)
                    .with("succeed", "failed", () => <SuccessIcon />)
                    .otherwise(() => <PendingIcon />),
                ),
                O.getWithDefault(<PendingIcon />),
              )}
            </div>
            <div className={style.children}>
              <div className={style.desc}>
                <PositionIcon />
                定位
              </div>
              <div className={style.desc}>
                <ScanIcon />
                扫描
              </div>
            </div>
          </div>
        )
      })}
      {scanItems.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        ""
      )}
    </div>
  )
}

export interface ScanStepItem {
  title: string
  id: string
  type: ProtocolType
  status: "success" | "pending" | "created"
  isLine: boolean
  isCurrent: boolean
}
export const StepLine: FC<{
  stepList: ScanStepItem[]
  isShowStatus: boolean
  isShowFlow?: boolean
  onSelect?: (id: string) => void
  onSelectType?: (type: string) => void
  isAnalysisPage?: boolean
  currentScanId?: string
}> = ({
  stepList,
  isShowStatus,
  onSelect,
  onSelectType,
  isAnalysisPage,
  currentScanId,
}) => {
  const [selectedScanId] = useAtom(SelectedScanIdAtom)
  const divRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isAnalysisPage) return
    let index = pipe(
      stepList,
      A.flatMap((s) => s.id),
      (s) =>
        s.map((v, k) => {
          if (v === currentScanId) {
            return k
          } else {
            return null
          }
        }),
      A.filter((s) => s !== null),
      A.head,
      F.toMutable,
    )
    let top = 60 * (index || 0)
    if (!divRef.current || stepList.length <= 2) return
    divRef.current.scrollTo({ top: top, behavior: "smooth" })
  }, [stepList, currentScanId, isAnalysisPage])

  return (
    <>
      <div
        ref={divRef}
        className={stepList.length === 0 ? "hidden" : style.main}
        style={
          isAnalysisPage
            ? {
                overflowY: "scroll",
                height: "12rem",
              }
            : {}
        }
      >
        {stepList.map((v, i) => {
          return (
            <div
              className={csn(
                "step-item",
                style.item,
                v.isCurrent ? style.active : "",
                v.isCurrent ? "active" : "",
              )}
              key={i}
              onClick={() => {
                onSelect ? onSelect(v.id) : ""
                onSelectType ? onSelectType(v.type) : ""
              }}
            >
              <div className={csn(style.icon, "step-icon")}>
                {match(v.type)
                  .with("LeftFemur", () => <LeftFemurIcon />)
                  .with("RightFemur", () => <RightFemurIcon />)
                  .with("LateralSpine", () => <LateralSpineIcon />)
                  .with("FullBody", () => <FullBodyIcon />)
                  .with("SmallAnimal", () => <SmallAnimalIcon />)
                  .with("LeftRightForearm", () => <ForearmIcon />)
                  .with("LeftForearm", () => <ForearmIcon />)
                  .with("RightForearm", () => <ForearmIcon />)
                  .with("LeftHand", () => <HandIcon />)
                  .with("RightHand", () => <RightHandIcon />)
                  .with("LeftOrthopedicHip", () => <OrthopedicHipIcon />)
                  .with("RightOrthopedicHip", () => <RightOrthopedicHipIcon />)
                  .with("LeftOrthopedicKnee", () => <OrthopedicKneeIcon />)
                  .with("RightOrthopedicKnee", () => (
                    <RightOrthopedicKneeIcon />
                  ))
                  .with("OrthostaticSpine", () => <OrthostaticSpineIcon />)
                  .with("WaterModel", () => <OrthostaticSpineIcon />)
                  .with("AtypicalFemurFracture", () => (
                    <AtypicalFemurFractureIcon />
                  ))
                  .with("LeftFemurOrthostaticSpine", () => <LeftFemurIcon />)
                  .otherwise(() => (
                    <LeftFemurIcon />
                  ))}
              </div>
              <div
                className={csn(
                  style.title,
                  v.isLine ? style.line : "",
                  "step-title flex a-center",
                )}
              >
                <div className={style.titleDesc}>{v.title}</div>
                {isShowStatus
                  ? match(v.status)
                      .with("success", () => <SuccessIcon />)
                      .with("pending", () => <PendingIcon />)
                      .otherwise(() => <PendingIcon />)
                  : ""}
              </div>
              <div className={csn(style.children, "step-children")}>
                <div className={csn(style.desc, "item")}>
                  <PositionIcon />
                  定位
                </div>
                <div className={csn(style.desc, "item")}>
                  <ScanIcon />
                  扫描
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {stepList.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        ""
      )}
    </>
  )
}
