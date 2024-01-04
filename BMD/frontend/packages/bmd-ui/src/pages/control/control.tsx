import { FC, useEffect } from "react"
import style from "@styles/pages/control/control.module.scss"
import csn from "classnames"
import { ControlInfo } from "@features/control/info"
import { ControlProcess } from "@features/control/process"
import {
  ControlStatusAtom,
  CurrentControlItemAtom,
  TimerListAtom,
  resetControlAtom,
} from "@atoms/control/control-atom"
import { useAtom, useSetAtom } from "jotai"

export const Control: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const reset = useSetAtom(resetControlAtom)
  const [currentItem, setCurrentItem] = useAtom(CurrentControlItemAtom)
  const [timerList, setTimerList] = useAtom(TimerListAtom)

  useEffect(() => {
    return () => {
      reset()
      setCurrentItem("")
      setControlStatus("init")
      timerList.map((v) => clearInterval(v))
    }
  }, [])

  return (
    <div className={csn(style.main, "flex j-between")}>
      <div className={csn(style.left, "flex column a-center j-between")}>
        <div className={style.content}>
          <ControlInfo />
        </div>
        <div
          className={csn(
            style.bottom,
            controlStatus === "firing" || controlStatus === "fired"
              ? style.firingBottom
              : "",
          )}
        >
          <ControlProcess />
        </div>
      </div>
      <div className={controlStatus === "init" ? "hidden" : style.right}>
        这里是图片
      </div>
    </div>
  )
}
