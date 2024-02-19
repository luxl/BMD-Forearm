import { atom } from "jotai/vanilla"
import { HubConnectionBuilder } from "@microsoft/signalr"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import { ZodSchema, ZodTypeDef } from "zod"
import { useAtomValue } from "jotai/react"
import { useEffect, useState } from "react"
import {
  concatWith,
  defer,
  delay,
  EMPTY,
  from,
  fromEvent,
  map,
  mergeMap,
  Observable,
  retry,
  startWith,
  takeLast,
  tap,
} from "rxjs"
import { pipe } from "@mobily/ts-belt"
import { retryPolicy } from "./signalr.ts"
import { Simulate } from "react-dom/test-utils"
import select = Simulate.select

const EventConnAtom = atom((get) => {
  const conn = new HubConnectionBuilder()
    .withUrl("/events")
    .withAutomaticReconnect(retryPolicy)
    .withHubProtocol(new MessagePackHubProtocol())
    .build()
  conn.onreconnecting((e) => console.error("SignalR reconnecting...", e))
  return conn
})

export function useServerEventsR<T, B extends ZodTypeDef, A>(
  subject: string,
  schema: ZodSchema<T, B, A>,
) {
  const conn = useAtomValue(EventConnAtom)
  const [event, setEvent] = useState<Observable<T>>(EMPTY)

  useEffect(() => {
    const openConn = defer(() => {
      if (conn.state === "Disconnected") {
        return conn.start()
      }
      return Promise.resolve()
    }).pipe(
      retry({
        delay: (error, retryCount) =>
          pipe(
            EMPTY.pipe(startWith(error)),
            delay(500),
            tap((e) =>
              console.error("server event connection error, ", e.toString()),
            ),
          ),
      }),
    )
    const s = fromEvent<T>(conn, subject)
    const y = pipe(
      s,
      tap((v) => {
        if (subject === "patient.his") {
          console.log(v)
        }
      }),
      map((t) => schema.parse(t)), //todo: if parse failed, the latter data will be lost which is incorrect

      retry({
        delay: (error, retryCount) =>
          pipe(
            EMPTY.pipe(startWith(error)),
            delay(500),
            tap((e) => console.error(e.toString())),
          ),
      }),
    )
    const r = pipe(
      openConn,
      concatWith(EMPTY),
      mergeMap(() => y),
    )
    setEvent(r)
  }, [conn, schema, subject])

  return event
}
