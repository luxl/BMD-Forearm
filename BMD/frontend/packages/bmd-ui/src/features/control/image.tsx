import { AcquisitionStatusAtom } from "@atoms/control/forearm-qa-atom"
import { Viewer } from "@features/image/viewer"
import style from "@styles/features/control/image.module.scss"
import { Progress } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"

export const Image: FC<{}> = () => {
  const [percent, setPercent] = useState(0)
  const [acquisitionStatus] = useAtom(AcquisitionStatusAtom)
  const time = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    let count = 0
    match(acquisitionStatus)
      .with("gather", (x) => {
        time.current = setInterval(() => {
          if (count < 99) {
            setPercent((prev) => prev + 1)
            count++
          } else {
            time.current && clearInterval(time.current)
          }
        }, 100)
      })
      .with("finished", () => {
        setPercent(100)
        time.current && clearInterval(time.current)
      })
      .otherwise(() => {
        setPercent(0)
        time.current && clearInterval(time.current)
      })
  }, [acquisitionStatus])

  return (
    <div className={style.main}>
      <div
        className={csn(
          style.processBox,
          acquisitionStatus === "gather" ? "" : "hidden",
        )}
      >
        <Progress
          className={csn(style.process)}
          status="active"
          percent={percent}
          size={[492, 20]}
        />
        <div className={style.desc}>图像采集中，请稍后...</div>
      </div>
      <div
        className={csn(
          style.errMsg,
          acquisitionStatus === "recapture" ? "" : "hidden",
        )}
      >
        本次采集未完成
      </div>
      <div>
        {/* <Viewer
          tileId={scanItem.scanId}
          image={image}
          tileAffine={tileAffine}
          refreshConcern={0}
          tileEnableOptions={{}}
        /> */}
      </div>
    </div>
  )
}
