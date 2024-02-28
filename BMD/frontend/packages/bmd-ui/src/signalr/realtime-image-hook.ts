import { DoubleEnergyImage } from "@schema/protocol/scan-schema.ts"
import { useEffect, useState } from "react"
import { atom, useAtomValue } from "jotai"
import { HubConnectionBuilder } from "@microsoft/signalr"
import { retryPolicy } from "./signalr.ts"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import {
  defer,
  delay,
  EMPTY,
  fromEvent,
  map,
  retry,
  startWith,
  switchMap,
  takeLast,
  tap,
} from "rxjs"
import { pipe } from "@mobily/ts-belt"

const ImageConnAtom = atom((get) => {
  const conn = new HubConnectionBuilder()
    .withUrl("/bmd-image")
    .withAutomaticReconnect(retryPolicy)
    .withHubProtocol(new MessagePackHubProtocol())
    .build()
  conn.onreconnecting((e) => console.error("SignalR reconnecting...", e))
  return conn
})

export const useRealtimeImage = (): DoubleEnergyImage | undefined => {
  const conn = useAtomValue(ImageConnAtom)
  const [image, setImage] = useState<DoubleEnergyImage>()

  useEffect(() => {
    const image$ = defer(() => {
      if (conn.state === "Disconnected") {
        return conn.start()
      }
      return Promise.resolve()
    }).pipe(
      takeLast(1),
      switchMap(() => fromEvent(conn, "double-energy-image")),
      map((s) => s as DoubleEnergyImage),
      retry({
        delay: (error, retryCount) =>
          pipe(
            EMPTY.pipe(startWith(error)),
            delay(500),
            tap((e) => console.error(e.toString())),
          ),
      }),
    )
    const sub = image$.subscribe(
      (img) => setImage(img),
      (e) => {
        console.error(e)
      },
    )
    return () => sub.unsubscribe()
  }, [conn])

  // const event$ = useServerEventsR(
  //   "double-energy-image",
  //   DoubleEnergyImageSchema,
  // )
  //
  // useEffect(() => {
  //   const s = event$.subscribe({
  //     next(v) {
  //       setImage(v)
  //     },
  //   })
  //   return () => s.unsubscribe()
  // }, [event$])

  return image
}
