import { FC } from "react"
import style from "@styles/pages/control/control.module.scss"
import csn from "classnames"
import { ControlInfo } from "@features/control/info"
import { ControlProcess } from "@features/control/process"
import { ControlStatusAtom } from "@atoms/control/control-atom"
import { useAtom } from "jotai"

export const Control: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)

  return <div className={csn(style.main, "flex j-between")}>
    <div className={csn(style.left, "flex column a-center j-between")}>
      <div className={style.content}>
        <ControlInfo />
      </div>
      <div className={style.bottom}>
        <ControlProcess />
      </div>
    </div>
    <div className={controlStatus === "init" ? "hidden" : style.right}>
      这里是图片
    </div>
  </div>
}