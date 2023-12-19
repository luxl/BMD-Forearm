import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr"
import { FC, useEffect, useRef, useState } from "react"
import * as base64js from "base64-js"
import { cameraApiClient } from "@api/camera-api"
import { DateTime } from "luxon"

const serverUrl = "/camera"

type VideoData = {
  time: string
  data: string
}

export const Monitor: FC<{}> = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const webm9MimeCodec = 'video/webm; codecs="vp9, opus"'
  const [mediaSource] = useState(new MediaSource())
  const [connection, setConnection] = useState<null | HubConnection>(null)

  useEffect(() => {
    const connect = new HubConnectionBuilder().withUrl(serverUrl).build()
    setConnection(connect)
    const open = async () => {
      return await cameraApiClient.openCamera(undefined)
    }

    open().catch((err) => console.log(err))
  }, [])

  useEffect(() => {
    if (connection) {
      connection!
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
    console.log("ref change")

    videoRef.current!.src = URL.createObjectURL(mediaSource)
  }, [videoRef])
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
      }}
    >
      <video
        controls
        autoPlay
        muted
        width={"100%"}
        height={"100%"}
        ref={videoRef}
      ></video>
    </div>
  )
}
