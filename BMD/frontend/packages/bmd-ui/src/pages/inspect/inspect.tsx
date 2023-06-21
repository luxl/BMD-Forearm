import VectorIcon from "@assets/icons/inspect/vector.svg"
import FullBodyImg from "@assets/imgs/inspect/body/full-body.png"
import { CheckingInformation } from "@features/inspect/checking-information"
import { CheckingParams } from "@features/inspect/checking-params"
import { StepLine } from "@features/inspect/step-line"
import style from "@styles/pages/inspect/inspect.module.scss"
import { Button } from "antd"
import csn from "classnames"
import { FC } from "react"
import { useLocation } from "wouter"
import { FollowUpImage } from "../../features/inspect/follow-up-image"
import { PositionAssistance } from "@features/inspect/position-assistance"
import { CheckControl } from "@features/inspect/check-control"

export const Inspect: FC<{
  protocolId: string
  patientId: string
}> = ({ protocolId, patientId }) => {
  const [location, setLocation] = useLocation()

  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <CheckingInformation />
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <StepLine stepList={
            [
              { title: "左侧股骨", status: "success", isLine: true, isCurrent: false },
              { title: "左侧股骨", status: "success", isLine: true, isCurrent: false },
              { title: "左侧股骨", status: "pending", isLine: true, isCurrent: false },
            ]
          } />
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
        </div>
        <div className={style.followUp}>
          <FollowUpImage />
        </div>
      </div>
      <div className={csn(style.control, "flex a-center")}>
        <CheckControl />
      </div>
    </div>
  </div>
}