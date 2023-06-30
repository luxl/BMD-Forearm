import { AllProtocolTemplateAtom, CurrentScanIdAtom, ScanStatusAtom, resetScanAtom } from "@atoms/study/protocol-scan-atom"
import { CheckIngControl } from "@features/inspect/checking-control"
import { CheckingInformation } from "@features/inspect/checking-information"
import { CheckingParams } from "@features/inspect/checking-params"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanStepItem, StepLine } from "@features/inspect/step-line"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { scanStatus } from "@schema/protocol/protocol-schema"
import { match } from "ts-pattern"

export const Inspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [selectViewScanId, setSelectViewScanId] = useState("")
  const protocolList = useAtomValue(AllProtocolTemplateAtom)
  const [stepList, setStepList] = useState<ScanStepItem[]>([])

  useEffect(() => {
    const list = pipe(
      protocolList,
      O.fromNullable,
      O.map(s => s.filter(v => v.id === protocolId)),
      O.map(s =>
        s.map(v =>
          v.scans?.map(scan => ({
            id: scan.scan?.id,
            title: scan.scan?.name + "",
            status: "created" as "success" | "pending" | "created",
            isLine: true,
            isCurrent: scan.scan?.id === selectViewScanId ? true : false
          }))
        )
      ),
      O.getWithDefault([] as any),
      A.deepFlat,
      F.toMutable,
    )
    setStepList(list as ScanStepItem[])
  }, [protocolList, selectViewScanId])

  useEffect(() => {
    const list = pipe(
      protocolList,
      O.fromNullable,
      O.map(s => s.filter(v => v.id === protocolId)),
      O.flatMap(s => s.flatMap(v => pipe(
        v.scans,
        O.fromNullable,
        O.map(v => v.map(s => {
          {
            if (s.scan?.id) {
              return { [s.scan.id]: "locating" }
            } else {
              return {}
            }
          }
        })),
        O.getWithDefault({})
      ))),
      O.getWithDefault({}),
      F.toMutable,
    )
    setScanStatus(Object.assign({}, list))
    const id = pipe(
      protocolList,
      A.filter(s => s.id === protocolId),
      O.flatMap(A.get(0)),
      O.flatMap(s => s.scans?.map(s => s.scan)),
      O.flatMap(A.get(0)),
      s => s ? s.id : null,
      F.toMutable
    )
    if (id) {
      setCurrentScanId(id)
    }
  }, [protocolList])


  const reset = useSetAtom(resetScanAtom);
  useEffect(() => {
    return () => reset();
  }, []);

  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <CheckingInformation studyId={studyId} />
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <StepLine stepList={stepList} isShowStatus={true}
            onSelect={(id) => setSelectViewScanId(id)} />
        </div>
      </div>
      <div className={style.params}>
        <CheckingParams protocolId={protocolId} selectViewScanId={selectViewScanId} />
      </div>
    </div>
    <div className={style.content}>
      <div className={csn(style.top, "flex")}>
        <div className={style.auxiliary}>
          <PositionAssistance />
          {/* 当前影像 */}
          {/* <CurrentImage /> */}
        </div>
        <div className={style.followUp}>
          <FollowUpImage patientId={patientId} studyId={studyId} />
        </div>
      </div>
      <div className={csn(style.control, "flex a-center")}>
        <CheckIngControl patientId={patientId} studyId={studyId} />
      </div>
    </div>
  </div>
}