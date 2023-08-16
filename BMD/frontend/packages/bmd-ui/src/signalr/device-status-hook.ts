import { atom } from "jotai/vanilla"
import { HubConnectionBuilder, IStreamSubscriber } from "@microsoft/signalr"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import {
  defer,
  delay,
  EMPTY,
  map,
  Observable,
  retry,
  startWith,
  switchMap,
  tap,
  skip,
  Unsubscribable,
} from "rxjs"
import { z } from "zod"
import { useAtomValue } from "jotai/react"
import { useEffect, useState } from "react"
import { fromSubscribable } from "rxjs/internal/observable/fromSubscribable"
import { pipe } from "@mobily/ts-belt"
import { retryPolicy } from "./signalr.ts"

const DeviceStatusConnAtom = atom((get) => {
  const conn = new HubConnectionBuilder()
    .withUrl("/device-status")
    .withAutomaticReconnect(retryPolicy)
    .withHubProtocol(new MessagePackHubProtocol())
    .build()
  conn.onreconnecting((e: any) => console.error("SignalR reconnecting...", e))
  return conn
})

interface SignalrStream<T> {
  subscribe(subscriber: IStreamSubscriber<T>): Unsubscribable
}

const deviceStatusSchema = z.object({
  TablePosition: z.number(),
  TableSpeed: z.number(),
  ArmPosition: z.number(),
  ArmSpeed: z.number(),
  IsTubeOn: z.boolean(),
  TubeVoltage: z.number(),
  TubeCurrent: z.number(),
  IsBeamLimiterOn: z.boolean(),
  IsScanning: z.boolean(),
  IsEmergencyStop: z.boolean(),
})

export type DeviceStatus = z.infer<typeof deviceStatusSchema>

export const useDeviceStatusR = () => {
  const conn = useAtomValue(DeviceStatusConnAtom)
  const [status, setStatus] = useState<Observable<DeviceStatus>>(EMPTY)

  useEffect(() => {
    const s: SignalrStream<DeviceStatus> = {
      subscribe(subscriber): Unsubscribable {
        const x = conn.stream("DeviceStatus").subscribe(subscriber)
        return {
          unsubscribe() {
            x.dispose()
          },
        }
      },
    }
    const y = defer(() => {
      if (conn.state === "Disconnected") {
        return conn.start()
      }
      return Promise.resolve()
    })
    const x = fromSubscribable(s)
    const r = pipe(
      y,
      skip(1),
      switchMap(() => x),
      map((v) => {
        // using zod to validate, though zod is not fast enough, but the device-status is about 50ms every msg, so it should be OK.
        // you can switch to using myzod or others, ref: https://moltar.github.io/typescript-runtime-type-benchmarks/
        return deviceStatusSchema.parse(v)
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
    setStatus(r)
  }, [conn])

  return status
}
