import { Subject } from "@microsoft/signalr"
import { pipe } from "@mobily/ts-belt"
import { vec2 } from "gl-matrix"
import * as Rx from "rxjs"
import * as Ro from "rxjs/operators"

type MouseTag = "mousedown" | "mousemove" | "mouseup" | "mouseleave"
export interface Drag {
  last: vec2
  origin: vec2
  second: vec2
  current: vec2
  tag: MouseTag
  button: number
}

export const initialDrag = (): Drag => ({
  last: vec2.create(),
  origin: vec2.create(),
  second: vec2.create(),
  current: vec2.create(),
  tag: "mouseup",
  button: 0,
})
export const createDrag = (
  downClient: vec2,
  button = 0,
): Rx.Observable<Drag> => {
  const cancel$ = Rx.merge(
    Rx.fromEvent<PointerEvent>(window, "mouseup"),
    Rx.fromEvent<PointerEvent>(window, "mouseleave"),
  )
  const body$ = pipe(
    Rx.merge(Rx.fromEvent<PointerEvent>(window, "mousemove"), cancel$),
    Ro.takeUntil(cancel$),
    Ro.scan(
      (
        acc: {
          last: vec2
          current: vec2
          tag: MouseTag
          second: vec2
          button: number
        },
        cur: PointerEvent,
      ) => {
        const r = {
          last: acc.current,
          current: vec2.fromValues(cur.clientX, cur.clientY),
          tag: cur.type as MouseTag,
          origin: downClient,
          second:
            acc.tag === "mousedown" && cur.type === "mousemove"
              ? vec2.fromValues(cur.clientX, cur.clientY)
              : acc.second,
          button: cur.type === "mousedown" ? cur.button : acc.button,
        }
        return r
      },
      {
        last: downClient,
        current: downClient,
        tag: "mousedown" as MouseTag,
        origin: downClient,
        second: downClient,
        button: button,
      },
    ),

    Ro.startWith({
      last: downClient,
      current: downClient,
      tag: "mousedown" as MouseTag,
      origin: downClient,
      second: downClient,
      button: button,
    }),
  )
  const last$ = body$.pipe(
    Ro.last(),
    Ro.map((x) => ({ ...x, tag: "mouseup" as MouseTag })),
  )
  return Rx.merge(body$, last$)
}
