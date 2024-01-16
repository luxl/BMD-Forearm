import { Progress, Slider } from "antd"
import { FC } from "react"
import style from "@styles/features/control/acquisition.module.scss"
import { CheckCircleFilled } from "@ant-design/icons"
import csn from "classnames"
import { AcquisitionStatusAtom } from "@atoms/control/forearm-qa-atom"
import { useAtomValue } from "jotai"

export const ImageView: FC<{}> = () => {
  const acquisitionStatus = useAtomValue(AcquisitionStatusAtom)

  return (
    <div className={style.imageView}>
      <div
        className={csn(
          style.sliderBox,
          acquisitionStatus === "gather" ? "" : "hidden",
        )}
      >
        <Progress
          className={style.process}
          percent={50}
          size={[520, 20]}
          trailColor={"white"}
        />
        <div className={style.desc}>
          {"图像采集中，请稍后..." || "采集完成"}
        </div>
      </div>
    </div>
  )
}
