import { atom } from "jotai/vanilla"
import { HubConnectionBuilder, IStreamSubscriber } from "@microsoft/signalr"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import {
  delay,
  EMPTY,
  map,
  retry,
  startWith,
  tap,
  skip,
  Unsubscribable,
  from,
  concatMap,
  takeLast,
  share,
} from "rxjs"
import { z } from "zod"
import { useAtomValue } from "jotai/react"
import { fromSubscribable } from "rxjs/internal/observable/fromSubscribable"
import { pipe } from "@mobily/ts-belt"
import { retryPolicy } from "./signalr.ts"
import { match } from "ts-pattern"

const ForearmDeviceStatusConnAtom = atom((get) => {
  const conn = new HubConnectionBuilder()
    .withUrl("/forearm/device-status")
    .withAutomaticReconnect(retryPolicy)
    .withHubProtocol(new MessagePackHubProtocol())
    .build()
  conn.onreconnecting((e: any) => console.error("SignalR reconnecting...", e))
  return conn
})

interface SignalrStream<T> {
  subscribe(subscriber: IStreamSubscriber<T>): Unsubscribable
}

const MachineStatusSchema = z.boolean()
type MachineStatus = z.infer<typeof MachineStatusSchema>

const StatusStreamAtom = atom((get) => {
  const conn = get(ForearmDeviceStatusConnAtom)

  return from(conn.start())
    .pipe(
      takeLast(1),
      map((v) => {
        return MachineStatusSchema.parse(v)
      }),
      retry({
        delay: (error, retryCount) =>
          pipe(
            EMPTY.pipe(startWith(error)),
            delay(500),
            tap((e) =>
              console.error(
                "parse device status error, please check schema definition or connection.",
                e,
              ),
            ),
          ),
      }),
    )
})


export const useForearmDeviceStatusR = () => {
  return useAtomValue(StatusStreamAtom)
}
