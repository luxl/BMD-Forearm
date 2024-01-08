import { FC, useEffect } from "react"
import style from "@styles/pages/control/control.module.scss"
import csn from "classnames"
import { ControlInfo } from "@features/control/info"
import { ControlProcess } from "@features/control/process"
import {
  QaStatusAtom,
  CurrentQaTypeAtom,
  resetControlAtom,
} from "@atoms/control/qa-atom"
import { useAtom, useSetAtom } from "jotai"

export const Control: FC<{}> = () => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const reset = useSetAtom(resetControlAtom)
  const [, setCurrentType] = useAtom(CurrentQaTypeAtom)

  useEffect(() => {
    return () => {
      reset()
      setCurrentType("")
      setQaStatus("init")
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
            qaStatus === "firing" || qaStatus === "fired"
              ? style.firingBottom
              : "",
          )}
        >
          <ControlProcess />
        </div>
      </div>
      <div className={qaStatus === "init" ? "hidden" : style.right}>
        这里是图片
      </div>
    </div>
  )
}
