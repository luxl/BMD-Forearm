import FullBodyImg from "@assets/imgs/system/full-body.png"
import HasTzImg from "@assets/imgs/system/has-tz.png"
import NotTzImg from "@assets/imgs/system/not-tz.png"
import { ProtocolType } from "@atoms/study/protocol-scan-atom"
import style from "@styles/features/system/report-mode.module.scss"
import { FC } from "react"
import { match } from "ts-pattern"

export const ReportModeOther: FC<{ type: ProtocolType }> = ({ type }) => {
  return (
    <div className={style.other}>
      <img
        src={match(type)
          .with("FullBody", () => FullBodyImg)
          .with(
            "LeftHand",
            "RightHand",
            "LeftOrthopedicKnee",
            "RightOrthopedicKnee",
            "LeftOrthopedicHip",
            "RightOrthopedicHip",
            "LateralSpine",
            () => NotTzImg,
          )
          .otherwise(() => HasTzImg)}
      />
    </div>
  )
}
