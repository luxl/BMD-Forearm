import { cameraApiClient } from "@api/camera-api"
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr"
import { Spin } from "antd"
import * as base64js from "base64-js"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import style from "@styles/features/control/acquisition.module.scss"
import { useAtom } from "jotai"
import { IsLoadingMonitorAtom } from "@atoms/control/forearm-qa-atom"

const serverUrl = "/camera"

type VideoData = {
  time: DateTime
  data: string
}

export const Monitor: FC<{}> = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const webm9MimeCodec = 'video/webm; codecs="vp9, opus"'
  const [mediaSource] = useState(new MediaSource())
  const [connection, setConnection] = useState<null | HubConnection>(null)
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)

  useEffect(() => {
    const connect = new HubConnectionBuilder().withUrl(serverUrl).build()
    setConnection(connect)
    return () => {
      const close = async () => {
        return await cameraApiClient.closeCamera(undefined)
      }
      close().catch((err) => console.log(err))
    }
  }, [])

  useEffect(() => {
    if (connection) {
      connection
        .start()
        .then(() => {
          console.log("Connected to SignalR hub")
        })
        .catch((error) => {
          console.error("Error connecting to SignalR hub:", error)
        })
      mediaSource.addEventListener("sourceopen", async () => {
        const sourceBuffer = mediaSource.addSourceBuffer(webm9MimeCodec)
        sourceBuffer.mode = "sequence"

        connection!.on("camera", async (r: VideoData) => {
          setLoading(false)
          const ba = base64js.toByteArray(r.data)
          console.log("camera ", r.time, " ", ba.length)
          if (r.data.length === 0) {
            return
          }

          sourceBuffer.appendBuffer(ba)
        })
      })
    }
  }, [connection])

  useEffect(() => {
    videoRef.current!.src = URL.createObjectURL(mediaSource)
  }, [videoRef])

  return (
    <div className={style.monitor}>
      <Spin
        size="large"
        spinning={loading}
        style={{ position: "absolute", top: "50%", left: "50%" }}
      />
      <div className={style.crosshair}>
        <div className={style.horizontal}></div>
        <div className={style.vertical}></div>
      </div>
      <video
        className={style.video}
        autoPlay
        muted={true}
        width={"100%"}
        height={"100%"}
        ref={videoRef}
      ></video>
    </div>
  )
}
