import {
  IsLoadingMonitorAtom,
  MediaStreamAtom,
} from "@atoms/control/forearm-qa-atom"
import style from "@styles/features/control/acquisition.module.scss"
import { Button, Spin, message } from "antd"
import { useAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useRef, useState } from "react"

// @ts-ignore
const constraints = (window.constraints = {
  audio: false,
  video: true,
})

export const Monitor: FC<{}> = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [mediaSource] = useState(new MediaSource())
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)
  const [mediaStream, setMediaStream] = useAtom(MediaStreamAtom)

  async function init() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setMediaStream(stream)
      // @ts-ignore
      videoRef.current.srcObject = stream
      setLoading(false)
    } catch (e) {
      console.log(e)
      message.error("调用摄像头失败，请检查摄像头")
    }
  }
  useEffect(() => {
    if (loading && videoRef.current) {
      init()
    }
  }, [loading])

  useEffect(() => {
    videoRef.current!.src = URL.createObjectURL(mediaSource)
  }, [videoRef])

  return (
    <div className={style.monitor}>
      <Spin
        size="large"
        spinning={loading}
        style={{ position: "absolute", top: "50%", left: "48.5%" }}
      />
      {/* <Button
        onClick={async () => {
          mediaStream?.getTracks().forEach((track) => track.stop())
        }}
      >
        关闭
      </Button> */}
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
