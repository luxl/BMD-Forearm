import { cameraApiClient } from "@api/camera-api"
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr"
import { Progress, Spin } from "antd"
import * as base64js from "base64-js"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import style from "@styles/features/control/image.module.scss"
import { useAtom, useAtomValue } from "jotai"
import {
  AcquisitionStatusAtom,
  IsLoadingMonitorAtom,
} from "@atoms/control/forearm-qa-atom"
import csn from "classnames"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"
import {
  ScanStatusAtom,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom"
import { match } from "ts-pattern"
import { CurrentAnalysisScanIdAtom } from "@atoms/analysis/analysis-atom"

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

  // const qaMsg$ = useServerEventsR("forearm.qa", z.any())

  // useEffect(() => {
  //   const s = qaMsg$.subscribe({
  //     next(v) {
  //       console.log(v)
  //     },
  //   })
  //   return () => {
  //     s.unsubscribe()
  //   }
  // }, [qaMsg$])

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
      <div>图像</div>
    </div>
  )
}
