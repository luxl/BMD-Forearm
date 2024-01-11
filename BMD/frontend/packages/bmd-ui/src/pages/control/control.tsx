import { FC, useEffect, useRef, useState } from "react"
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
import { match } from "ts-pattern"
import { QaReport } from "@features/control/report"

export const Control: FC<{}> = () => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const reset = useSetAtom(resetControlAtom)
  const [, setCurrentType] = useAtom(CurrentQaTypeAtom)
  const [element, setElement] = useState<HTMLDivElement | null>(null)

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
          <ControlProcess element={element} />
        </div>
      </div>
      <div
        className={match(qaStatus)
          .with("init", "finished", () => "hidden")
          .otherwise(() => style.right)}
      >
        这里是图片
      </div>
      <div
        style={{
          position: "absolute",
          left: "40%",
          zIndex: -1,
        }}
      >
        <QaReport setElement={setElement} />
      </div>
    </div>
  )
}
