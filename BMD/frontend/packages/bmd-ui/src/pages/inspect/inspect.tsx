import VectorIcon from "@assets/icons/inspect/vector.svg"
import FullBodyImg from "@assets/imgs/inspect/body/full-body.png"
import { CheckingInformation } from "@features/inspect/checking-information"
import style from "@styles/pages/inspect/inspect.module.scss"
import { Button } from "antd"
import csn from "classnames"
import { FC } from "react"
import { useLocation } from "wouter"

export const Inspect: FC<{
  protocolId: string
  patientId: string
}> = ({ protocolId, patientId }) => {
  const [location, setLocation] = useLocation()

  return <div className={csn(style.main, "flex")}>
    <div className={style.left}>
      <CheckingInformation />
      <div className={style.scan}></div>
      <div className={style.params}></div>
    </div>
    <div className={style.content}>
      <div className={csn(style.top, "flex")}>
        <div className={style.auxiliary}></div>
        <div className={style.followUp}></div>
      </div>
      <div className={csn(style.control, "flex a-center")}></div>
    </div>
  </div>
}