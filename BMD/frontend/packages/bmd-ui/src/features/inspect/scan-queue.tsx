import {FC, useEffect, useMemo} from "react";
import style from "@styles/features/inspect/step-line.module.scss"
import SuccessIcon from "@assets/icons/inspect/success.svg"
import PendingIcon from "@assets/icons/inspect/pending.svg"
import csn from "classnames"
import {match, P} from "ts-pattern";
import {Empty, message} from "antd";
import {useAtom} from "jotai/react";
import {CurrentScanIdAtom, ProtocolDetailsAtom, ScanStatus, ScanStatusAtom} from "@atoms/study/protocol-scan-atom.ts";
import {A, AD, ADR, AR, D, O, pipe} from "@mobily/ts-belt";
import {protocolApiClient} from "@api/protocol-api.ts";
import {useAtomValue} from "jotai";

type ScanQueueItem = {
  scanId: string,
  title: string
}

// 扫描队列
export const ScanQueue: FC<{
  protocolId: string,
}> = ({ protocolId}) => {
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [allScanStatus, setAllScanStatus] = useAtom(ScanStatusAtom)

  useEffect(() => {
    setProtocolDetails(ADR.makeLoading)
    const q = AR.make(protocolApiClient.getProtocolDetail({params: {id: protocolId}}))
    q.then(r => {
      setProtocolDetails(AD.Complete(r))
    })
  }, [protocolId, setProtocolDetails])

  // init scan status
  useEffect(() => {
    match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), p => {
        const status = pipe(
          p.scans,
          A.map(s => [s.scan.id, "locating"] as [string, ScanStatus]),
          D.fromPairs
        )
        setAllScanStatus(status)
      })
      .otherwise(() => {})
  }, [protocolDetails])

  const scanItems = useMemo(() => {
    return match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), p => {
        console.log(p)
        return p.scans.map(s => ({
          scanId: s.scan.id,
          title: s.scan.name ? s.scan.name : "未命名扫描名称"
        }))
      })
      .with(ADR.CompleteError(P.select()), e => {
        message.error("获取扫描信息失败")
        return A.makeEmpty<ScanQueueItem>()
      })
      .otherwise(() => A.makeEmpty<ScanQueueItem>())
  }, [protocolDetails])

  return <>
    <div className={style.main}>
      {scanItems.map((v, i) => {
        return (<div className={csn(style.item, currentScanId === v.scanId ? style.active : "")} key={i}
          onClick={() => setCurrentScanId(v.scanId)}>
          <div className={style.icon}></div>
          <div className={csn(style.title, style.line, "flex a-center")}>
            <div className={style.titleDesc}>{v.title}</div>
            {
              pipe(
                allScanStatus,
                D.get(v.scanId),
                O.map(status =>
                  match(status)
                    .with("succeed", "failed",() => <SuccessIcon/>)
                    .otherwise(() => <PendingIcon/>)
                ),
                O.getWithDefault(<PendingIcon/>)
              )
            }
          </div>
          <div className={style.children}>
            <div className={style.desc}>定位</div>
            <div className={style.desc}>扫描</div>
          </div>
        </div>)
      })}
    </div>
  </>
}

export interface ScanStepItem {
  title: string,
  id: string,
  status: "success" | "pending" | "created",
  isLine: boolean
  isCurrent: boolean
}
export const StepLine: FC<{
  stepList: ScanStepItem[],
  isShowStatus: boolean,
  onSelect?: (id: string) => void
}> = ({ stepList, isShowStatus, onSelect }) => {
  return <>
    <div className={style.main}>
      {stepList.map((v, i) => {
        return (<div className={csn(style.item, v.isCurrent ? style.active : "")} key={i}
                     onClick={() => onSelect ? onSelect(v.id) : ""}>
          <div className={style.icon}></div>
          <div className={csn(style.title, v.isLine ? style.line : "", "flex a-center")}>
            <div className={style.titleDesc}>{v.title}</div>
            {isShowStatus ?
              match(v.status)
                .with("success", () => <SuccessIcon />)
                .with("pending", () => <PendingIcon />)
                .otherwise(() => <PendingIcon />) : ""}
          </div>
          <div className={style.children}>
            <div className={style.desc}>定位</div>
            <div className={style.desc}>扫描</div>
          </div>
        </div>)
      })}
    </div>
    {stepList.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} /> : ""}
  </>
}