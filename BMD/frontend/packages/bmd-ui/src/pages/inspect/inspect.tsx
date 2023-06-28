import { CheckIngControl } from "@features/inspect/checking-control"
import { CheckingInformation } from "@features/inspect/checking-information"
import { CheckingParams } from "@features/inspect/checking-params"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { StepLine } from "@features/inspect/step-line"
import style from "@styles/pages/inspect/inspect.module.scss"
import csn from "classnames"
import { FC, useEffect } from "react"
import { useLocation } from "wouter"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { AllProtocolTemplateAtom, CurrentScanId, ScanStatusAtom } from "@atoms/study/protocol-scan-atom"
import { useAtom, useAtomValue } from "jotai/react"

export const Inspect: FC<{
  protocolId: string
  studyId: string
}> = ({ protocolId, studyId }) => {
  const [location, setLocation] = useLocation()
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanId)
  const allProtocol = useAtomValue(AllProtocolTemplateAtom)

  useEffect(() => {
    console.log(allProtocol)
    console.log(allProtocol)
  }, [])

  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <CheckingInformation studyId={studyId} />
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <StepLine
            stepList={
              [
                { title: "左侧股骨", status: "success", isLine: true, isCurrent: true },
                { title: "左侧股骨", status: "success", isLine: true, isCurrent: false },
                { title: "左侧股骨", status: "pending", isLine: true, isCurrent: false },
              ]
            } isShowStatus={true}
          />
        </div>
      </div>
      <div className={style.params}>
        <CheckingParams />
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
          <FollowUpImage />
        </div>
      </div>
      <div className={csn(style.control, "flex a-center")}>
        <CheckIngControl />
      </div>
    </div>
  </div>
}