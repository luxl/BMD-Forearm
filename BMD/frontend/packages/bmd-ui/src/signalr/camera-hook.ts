import { ImageStreamConn, SignalrStream } from "./signalr.ts"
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
  Unsubscribable,
} from "rxjs"
import { fromSubscribable } from "rxjs/internal/observable/fromSubscribable"
import { useEffect, useState } from "react"
import { pipe } from "@mobily/ts-belt"

const NewImageStream = () => {
  const conn = ImageStreamConn
  const s: SignalrStream<ArrayBuffer> = {
    subscribe(subscriber): Unsubscribable {
      const x = conn.stream("StreamImages").subscribe(subscriber)
      return {
        unsubscribe() {
          x.dispose()
        },
      }
    },
  }

  return from(
    conn.state === "Disconnected" ? conn.start() : Promise.resolve(),
  ).pipe(
    takeLast(1),
    concatMap(() => fromSubscribable(s)),
    map((v) => {
      return v as ArrayBuffer
    }),
    share(),
    retry({
      delay: (error, _) =>
        pipe(
          EMPTY.pipe(startWith(error)),
          delay(2000),
          tap((e) =>
            console.error(
              "parse device-state error, please check schema definition or connection.",
              e,
            ),
          ),
        ),
    }),
  )
}

export const useCameraImageStream = () => {
  const [image, setImage] = useState<ArrayBuffer | null>(null)
  useEffect(() => {
    const sub = NewImageStream().subscribe(setImage)
    return () => sub.unsubscribe()
  }, [])

  return image
}
