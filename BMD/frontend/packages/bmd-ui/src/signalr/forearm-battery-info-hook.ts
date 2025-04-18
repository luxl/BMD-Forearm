import { HubConnectionBuilder, IStreamSubscriber } from "@microsoft/signalr"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import { pipe } from "@mobily/ts-belt"
import { useAtomValue } from "jotai/react"
import { atom } from "jotai/vanilla"
import {
  concatMap,
  delay,
  EMPTY,
  from,
  map,
  retry,
  share,
  startWith,
  takeLast,
  tap,
  Unsubscribable
} from "rxjs"
import { fromSubscribable } from "rxjs/internal/observable/fromSubscribable"
import { z } from "zod"
import { retryPolicy } from "./signalr.ts"

const ForearmBatteryInfoConnAtom = atom((get) => {
  const conn = new HubConnectionBuilder()
    .withUrl("/forearm-battery-info")
    .withAutomaticReconnect(retryPolicy)
    .withHubProtocol(new MessagePackHubProtocol())
    .build()
  conn.onreconnecting((e: any) => console.error("SignalR reconnecting...", e))
  return conn
})

interface SignalrStream<T> {
  subscribe(subscriber: IStreamSubscriber<T>): Unsubscribable
}

const BatteryBasicInfoSchema = z.object({
  StateOfCharge: z.number(),
  Current: z.number(),
  ChargingState: z.enum(["Idle", "Charging", "DisCharging"]),
})

const BatteryErrorInfoSchema = z.object({

})

const ForearmBatteryInfoSchema = z.object({
  BasicInfo: BatteryBasicInfoSchema,
  ErrorInfo: BatteryErrorInfoSchema
})
export type ForearmBatteryInfo = z.infer<typeof ForearmBatteryInfoSchema>

const StatusStreamAtom = atom((get) => {
  const conn = get(ForearmBatteryInfoConnAtom)
  const s: SignalrStream<ForearmBatteryInfo> = {
    subscribe(subscriber): Unsubscribable {
      const x = conn.stream("ForearmBatteryInfo").subscribe(subscriber)
      return {
        unsubscribe() {
          x.dispose()
        },
      }
    },
  }
  return from(conn.state === "Disconnected" ? conn.start() : Promise.resolve())
    .pipe(
      takeLast(1),
      concatMap(() => fromSubscribable(s)),
      map((v) => {
        return ForearmBatteryInfoSchema.parse(v)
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
    ).pipe(
      share({
        resetOnError: false,
        resetOnComplete: false,
        resetOnRefCountZero: false,
      }),
    )
})


export const useForearmBatteryInfoR = () => {
  return useAtomValue(StatusStreamAtom)
}
