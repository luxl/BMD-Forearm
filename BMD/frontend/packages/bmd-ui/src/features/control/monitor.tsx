import {
  IsConnectedMonitorAtom,
  MediaStreamAtom,
} from "@atoms/control/forearm-qa-atom"
import style from "@styles/features/control/acquisition.module.scss"
import { Button, Spin, message } from "antd"
import { useAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"
import csn from "classnames"
import { useCameraImageStream } from "../../signalr/camera-hook.ts"
import { cameraApiClient } from "@api/camera-api.ts"

// @ts-ignore
const constraints = (window.constraints = {
  audio: false,
  video: true,
})

export const Monitor: FC<{}> = () => {
  const cameraImageBuffer = useCameraImageStream()

  useEffect(() => {
    // 打开摄像头
    cameraApiClient
      .openCamera(undefined)
      .then((_) => {})
      .catch((err) => {
        message.error({
          key: "camera-failed",
          content: "打开摄像头失败，请检查摄像头",
        })
      })
  }, [])

  useEffect(() => {
    return () => {
      // 关闭摄像头
      cameraApiClient.closeCamera(undefined).catch((err) => {
        console.error("关闭摄像头失败", err)
      })
    }
  }, [])

  useEffect(() => {
    if (cameraImageBuffer === null) {
      return
    }
    const blob = new Blob([cameraImageBuffer])
    const url = URL.createObjectURL(blob)
    const img = document.getElementById("camera-img") as HTMLImageElement
    img.src = url
    img.onload = (_) => URL.revokeObjectURL(url)
  }, [cameraImageBuffer])

  // const videoRef = useRef<HTMLVideoElement>(null)
  // const [mediaSource] = useState(new MediaSource())
  // const [isConnectedMonitor] = useAtom(IsConnectedMonitorAtom)
  // const [loading, setLoading] = useState(false)
  // const [mediaStream, setMediaStream] = useAtom(MediaStreamAtom)
  //
  // async function init() {
  //   try {
  //     const stream = await navigator.mediaDevices.getUserMedia(constraints)
  //     setMediaStream(stream)
  //     // @ts-ignore
  //     videoRef.current.srcObject = stream
  //     setLoading(false)
  //   } catch (e) {
  //     setLoading(false)
  //     console.log(e)
  //     message.error("调用摄像头失败，请检查摄像头")
  //   }
  // }
  // useEffect(() => {
  //   if (isConnectedMonitor) {
  //     setLoading(true)
  //     init()
  //   } else {
  //     mediaStream?.getTracks().forEach((track) => track.stop())
  //   }
  // }, [isConnectedMonitor])
  //
  // useEffect(() => {
  //   if (videoRef.current)
  //     videoRef.current.src = URL.createObjectURL(mediaSource)
  // }, [videoRef])

  return (
    <div className={style.monitor}>
      <Spin
        size="large"
        spinning={false}
        style={{ position: "absolute", top: "50%", left: "48.5%" }}
      />
      <div className={csn(style.crosshair, "crosshair")}>
        <div className={csn(style.horizontal, "horizontal")}></div>
        <div className={csn(style.vertical, "vertical")}></div>
      </div>

      <img
        id={"camera-img"}
        className={csn(style.video, "monitor-video")}
        alt={"摄像头加载中"}
      />

      {/*<video*/}
      {/*  className={csn(style.video, "monitor-video")}*/}
      {/*  autoPlay*/}
      {/*  muted={true}*/}
      {/*  ref={videoRef}*/}
      {/*></video>*/}
    </div>
  )
}
