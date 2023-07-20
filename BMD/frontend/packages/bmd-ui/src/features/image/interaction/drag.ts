import { Subject } from "@microsoft/signalr"
import { pipe } from "@mobily/ts-belt"
import { vec2 } from "gl-matrix"
import * as Rx from "rxjs"
import * as Ro from "rxjs/operators"

type MouseTag = "mousedown" | "mousemove" | "mouseup"
export interface Drag {
  last: vec2
  origin: vec2
  second: vec2
  current: vec2
  tag: MouseTag
}

export const initialDrag: Drag = {
  last: vec2.create(),
  origin: vec2.create(),
  second: vec2.create(),
  current: vec2.create(),
  tag: "mouseup",
}
export const createDrag = (downClient: vec2): Rx.Observable<Drag> =>
  pipe(
    Rx.fromEvent<PointerEvent>(window, "mousemove"),
    Ro.takeUntil(Rx.fromEvent(window, "mouseup")),
    Ro.scan(
      (
        acc: {
          last: vec2
          current: vec2
          tag: MouseTag
          second: vec2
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
        }
        return r
      },
      {
        last: downClient,
        current: downClient,
        tag: "mousedown" as MouseTag,
        origin: downClient,
        second: downClient,
      },
    ),
    Ro.startWith({
      last: downClient,
      current: downClient,
      tag: "mousedown" as MouseTag,
      origin: downClient,
      second: downClient,
    }),
  )
