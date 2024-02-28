import {
  CurrentQaTypeAtom,
  QaStatusAtom,
  resetControlAtom,
} from "@atoms/control/qa-atom"
import { ImageViewer } from "@features/control/image-viewer"
import { ControlInfo } from "@features/control/info"
import { ControlProcess } from "@features/control/process"
import { QaReport } from "@features/control/report"
import { D } from "@mobily/ts-belt"
import { ImageMask } from "@schema/analysis/analysis-roi-schema"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import style from "@styles/pages/control/control.module.scss"
import { message } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { useReactToPrint } from "react-to-print"
import { match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"

export const Control: FC<{}> = () => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const reset = useSetAtom(resetControlAtom)
  const [, setCurrentType] = useAtom(CurrentQaTypeAtom)
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [qaId, setQaId] = useState(uuidv4())

  const [doubleEnergyImage, setDoubleEnergyImage] =
    useState<DoubleEnergyImage>()
  const [imageMask, setImageMask] = useState<ImageMask>(D.makeEmpty())

  useEffect(() => {
    return () => {
      reset()
      setCurrentType("")
      setQaStatus("init")
      message.destroy()
    }
  }, [])

  const handlePrint = useReactToPrint({
    onBeforePrint: () => {},
    content: () => element,
    onAfterPrint: () => {
      // console.log("打印结束")
    },
    onPrintError: (e) => {
      console.log(e)
    },
  })

  return (
    <div className={csn(style.main, "flex j-between")}>
      <div className={csn(style.left, "flex column a-center j-between")}>
        <div className={style.content}>
          <ControlInfo
            qaId={qaId}
            setQaId={setQaId}
            setDoubleEnergyImage={setDoubleEnergyImage}
            setImageMask={setImageMask}
          />
        </div>
        <div
          className={csn(
            style.bottom,
            qaStatus === "firing" || qaStatus === "fired"
              ? style.firingBottom
              : "",
          )}
        >
          <ControlProcess
            element={element}
            handlePrint={handlePrint}
            qaId={qaId}
            setQaId={setQaId}
          />
        </div>
      </div>
      <div
        className={match(qaStatus)
          .with("init", "finished", () => "hidden")
          .otherwise(() => style.right)}
      >
        {!doubleEnergyImage ? (
          <div className={style.empty}>QA模型</div>
        ) : (
          <div className={style.image}>
            <ImageViewer
              doubleEnergyImage={doubleEnergyImage}
              imageMask={imageMask}
              id={qaId}
            />
          </div>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: "30%",
          zIndex: -1,
        }}
      >
        <QaReport setElement={setElement} />
      </div>
    </div>
  )
}
