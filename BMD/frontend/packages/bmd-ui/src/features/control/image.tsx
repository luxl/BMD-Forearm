import { cameraApiClient } from "@api/camera-api"
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr"
import { Progress, Spin } from "antd"
import * as base64js from "base64-js"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import style from "@styles/features/control/image.module.scss"
import { useAtom } from "jotai"
import { IsLoadingMonitorAtom } from "@atoms/control/forearm-qa-atom"
import csn from "classnames"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"

export const Image: FC<{}> = () => {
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
      <div className={style.processBox}>
        <Progress
          className={style.process}
          status="active"
          percent={80}
          size={[492, 20]}
        />
        <div className={style.desc}>图像采集中，请稍后...</div>
      </div>
    </div>
  )
}
