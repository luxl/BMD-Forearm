import { AllProtocolTemplateAtom, CurrentScanIdAtom, ScanStatusAtom, resetScanAtom } from "@atoms/study/protocol-scan-atom"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import { ScanParams } from "@features/inspect/scan-params.tsx"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanStepItem, ScanQueue } from "@features/inspect/scan-queue.tsx"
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
  const reset = useSetAtom(resetScanAtom);
  useEffect(() => {
    return () => reset();
  }, []);

  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <StudyInformation studyId={studyId} />
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <ScanQueue protocolId={protocolId}/>
        </div>
      </div>
      <div className={style.params}>
        <ScanParams/>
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
        <ScanControl patientId={patientId} studyId={studyId} />
      </div>
    </div>
  </div>
}