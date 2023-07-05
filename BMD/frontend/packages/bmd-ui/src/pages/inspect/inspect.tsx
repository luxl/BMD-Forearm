import { CurrentScanIdAtom, ScanStatusAtom, resetScanAtom } from "@atoms/study/protocol-scan-atom"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import { ScanParams } from "@features/inspect/scan-params.tsx"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanQueue } from "@features/inspect/scan-queue.tsx"
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai/react"
import { FC, useEffect, useMemo, useState } from "react"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { match } from "ts-pattern"
import { CurrentImage } from "@features/inspect/current-image"

export const Inspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom);
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)

  const isLocating = useMemo(() => {
    return match([scanStatus[currentScanId]])
      .with(["locating"], () => { return true }).otherwise(() => false)
  }, [scanStatus, currentScanId

  ])
  useEffect(() => {
    return () => reset();
  }, []);


  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <StudyInformation studyId={studyId} />
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <ScanQueue protocolId={protocolId} />
        </div>
      </div>
      <div className={style.params}>
        <ScanParams />
      </div>
    </div>
    <div className={style.content}>
      <div className={csn(style.top, "flex")}>
        <div className={style.auxiliary}>
          {!isLocating ?
            // 当前图像
            <CurrentImage /> :
            // 定位辅助
            <PositionAssistance />}
        </div>
        <div className={style.followUp}>
          <FollowUpImage patientId={patientId} studyId={studyId} />
        </div>
      </div>
      <div className={csn(style.control, "flex a-center")}>
        <ScanControl patientId={patientId} studyId={studyId} />
      </div>
    </div>
  </div>
}