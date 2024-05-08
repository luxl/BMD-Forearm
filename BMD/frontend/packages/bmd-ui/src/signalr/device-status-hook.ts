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

const MotorStatus = z.object({
  State: z.enum([
    "disconnected",
    "released",
    "fault",
    "moving",
    "speed_moving",
    "resetting",
    "speed_steady",
    "anchored",
    "speed_decreasing",
    "connected",
  ]),
  TablePosition: z.number(),
  TableSpeed: z.number(),
  IsResetOk: z.boolean(),
})

const TubeStatus = z.object({
  State: z.enum(["disconnected", "hang_up", "querying_param", "ok", "unknown"]),
  IsTubeOn: z.boolean(),
  TubeVoltage: z.number(),
  TubeCurrent: z.number(),
  Temperature: z.number(),
})

const ScanStatus = z.object({
  State: z.enum(["idle", "scanning", "paused"]),
})

const MachineStatus = z.object({
  MachineState: z
    .enum(["not_init", "self_checking", "normal", "emergency_stop"])
    .or(z.string()),
})

const DetectorStatus = z.object({
  State: z.enum(["disconnected", "hand_up", "idle", "busy"]),
  PfbTemp: z.number(),
  Pcm0Temp: z.number(),
  Pcm1Temp: z.number(),
  HighVoltage: z.number(),
})

const deviceStatusSchema = z.object({
  Machine: MachineStatus.nullable(),
  Arm: MotorStatus.nullable(),
  Table: MotorStatus.nullable(),
  Tube: TubeStatus.nullable(),
  Scan: ScanStatus.nullable(),
  Detector: DetectorStatus.nullable(),
})

const StatusStreamAtom = atom((get) => {
  const conn = get(DeviceStatusConnAtom)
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
  // this observable must be hot, or it will call server every time subscribed, which should be avoided
  // ref: https://rxjs.dev/deprecations/multicasting
  return from(conn.state === "Disconnected" ? conn.start() : Promise.resolve())
    .pipe(
      takeLast(1),
      concatMap(() => fromSubscribable(s)),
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
    .pipe(
      share({
        resetOnError: false,
        resetOnComplete: false,
        resetOnRefCountZero: false,
      }),
    )
})

export type DeviceStatus = z.infer<typeof deviceStatusSchema>

export const useDeviceStatusR = () => {
  return useAtomValue(StatusStreamAtom)
}
