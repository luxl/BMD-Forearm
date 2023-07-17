import { resetScanAtom } from "@atoms/study/protocol-scan-atom"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { ScanControl } from "@features/inspect/scan-control.tsx"
import { ScanParams } from "@features/inspect/scan-params.tsx"
import { ScanQueue } from "@features/inspect/scan-queue.tsx"
import { StudyInformation } from "@features/inspect/study-information.tsx"
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"
import { useSetAtom } from "jotai/react"
import { FC, useEffect } from "react"
import { FollowUpImage } from "../../features/inspect/follow-up-image"

export const Inspect: FC<{
  protocolId: string
  studyId: string
  patientId: string
}> = ({ protocolId, studyId, patientId }) => {
  const reset = useSetAtom(resetScanAtom)

  useEffect(() => {
    const listener = (e: any) => {
      e.preventDefault()
      e.returnValue = "该检查未完成"
    }
    window.addEventListener("beforeunload", listener)
    return () => {
      window.removeEventListener("beforeunload", listener)
      reset()
    }
  }, [])

  return (
    <div className={csn(style.main, "flex")}>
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
            <PositionAssistance />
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
  )
}
