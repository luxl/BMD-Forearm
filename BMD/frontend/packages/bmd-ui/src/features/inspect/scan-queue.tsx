import { protocolApiClient } from "@api/protocol-api"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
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
} from "@atoms/study/protocol-scan-atom.ts"
import { A, AD, ADR, AR, D, O, pipe } from "@mobily/ts-belt"
import style from "@styles/features/inspect/step-line.module.scss"
import { Empty } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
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

  useEffect(() => {
    setProtocolDetails(ADR.makeLoading)
    const q = AR.make(
      protocolApiClient.getProtocolDetail({ params: { id: protocolId } }),
    )
    q.then((r) => {
      setProtocolDetails(AD.Complete(r))
    })
  }, [protocolId, setProtocolDetails])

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
          A.map((s) => [s.scan.id, "waiting-locating"] as [string, ScanStatus]),
        )
        const status = pipe(scanStatusArray, D.fromPairs)
        setAllScanStatus(status)
        setProtocolDetailInit(true)
        // set the entry current-scan-id and select-scan-id, they are the same at the beginning
        const firstNotStartOrScanningId = pipe(
          scanStatusArray,
          A.find((s) => s[1] === "waiting-locating"),
          O.getWithDefault<[string, ScanStatus]>(["", "waiting-locating"]),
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

  return (
    <>
      <div
        className={csn(
          scanItems.length === 0 ? "hidden" : "",
          style.main,
          "step",
        )}
      >
        {scanItems.map((v, i) => {
          return (
            <>
              <div
                className={csn(
                  style.item,
                  "step-item",
                  selectedScanId === v.scanId ? style.active : "",
                  selectedScanId === v.scanId ? "active" : "",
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
                    .with("RightOrthopedicHip", () => (
                      <RightOrthopedicHipIcon />
                    ))
                    .with("LeftOrthopedicKnee", () => <OrthopedicKneeIcon />)
                    .with("RightOrthopedicKnee", () => (
                      <RightOrthopedicKneeIcon />
                    ))
                    .with("OrthostaticSpine", () => <OrthostaticSpineIcon />)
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
                <div className={csn(style.children, "children")}>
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
              <div
                className={csn(
                  style.item,
                  "step-item",
                  selectedScanId === v.scanId ? style.active : "",
                  selectedScanId === v.scanId ? "active" : "",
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
                    .with("RightOrthopedicHip", () => (
                      <RightOrthopedicHipIcon />
                    ))
                    .with("LeftOrthopedicKnee", () => <OrthopedicKneeIcon />)
                    .with("RightOrthopedicKnee", () => (
                      <RightOrthopedicKneeIcon />
                    ))
                    .with("OrthostaticSpine", () => <OrthostaticSpineIcon />)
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
                <div className={csn(style.children, "children")}>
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
            </>
          )
        })}
        {scanItems.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          ""
        )}
      </div>
    </>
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
}> = ({ stepList, isShowStatus, onSelect, onSelectType }) => {
  return (
    <>
      <div className={stepList.length === 0 ? "hidden" : style.main}>
        {stepList.map((v, i) => {
          return (
            <div
              className={csn(
                "step-item",
                style.item,
                v.isCurrent ? style.active : "",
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
      </div>
      {stepList.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        ""
      )}
    </>
  )
}

const ForearmIcon = () => {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g clip-path="url(#clip0_5394_60966)">
        <rect
          width="24"
          height="24"
          rx="2"
          transform="matrix(-1 0 0 1 24 0)"
          fill="black"
        />
        <path
          d="M20.6906 14.0019C20.7591 13.6048 20.8886 12.0713 20.5369 11.1899C20.1852 10.3085 19.9217 9.90001 18.8592 9.64271C16.3553 9.03636 15.3812 11.1899 14.8656 11.4899C14.0638 11.9565 11.9175 11.1755 11.5948 10.4881C11.2721 9.80072 11.5948 6.57512 8.12179 6.57512C6.0269 6.48131 4.26643 7.75917 4.75245 10.5471C5.23847 13.335 7.09751 12.8154 8.36662 12.8154C10.5876 13.0553 11.8878 15.4898 12.4068 17.166V31.4153H17.2056V20.7027C17.2056 20.4884 17.1538 17.4905 18.8592 16.6763C20.2234 16.025 20.6222 14.399 20.6906 14.0019Z"
          fill="white"
          stroke="#777777"
        />
        <path
          d="M9.29187 6.62322C11.6959 6.18251 12.6725 0.757724 12.8604 -1.89958V-4.1875H-5.05938V7.30071C-1.1672 6.74315 -0.329696 3.09499 -0.191396 0.562467C-0.136397 -0.444643 1.07922 -0.428571 1.81923 -1.1139C2.14567 -1.41622 3.45144 -1.69335 3.45144 -1.1139C1.23163 5.96041 -3.14736 8.66955 -5.05938 9.13983V11.5836C-4.59304 11.3065 0.606728 10.4499 1.49279 11.5836C2.37885 12.7173 -0.256014 15.1359 -0.862264 15.413C-2.13073 15.6952 -4.18887 14.019 -5.05938 13.1456V18.6378C1.32956 22.0641 4.82716 16.3451 5.48005 15.413C6.13293 14.4808 5.93318 12.6554 5.74073 12.4808C4.10109 10.7674 4.84778 8.51344 5.01714 8.1558C5.8716 6.1264 9.04843 6.62322 9.29187 6.62322Z"
          fill="white"
          stroke="#777777"
        />
      </g>
      <rect
        x="-0.5"
        y="0.5"
        width="23"
        height="23"
        rx="1.5"
        transform="matrix(-1 0 0 1 23 0)"
        stroke="black"
      />
      <defs>
        <clipPath id="clip0_5394_60966">
          <rect
            width="24"
            height="24"
            rx="2"
            transform="matrix(-1 0 0 1 24 0)"
            fill="white"
          />
        </clipPath>
      </defs>
    </svg>
  )
}
