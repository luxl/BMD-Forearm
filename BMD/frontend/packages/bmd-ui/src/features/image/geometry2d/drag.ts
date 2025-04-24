import { mat3, mat4, vec2 } from "gl-matrix"
import { useEffect, useMemo, useState } from "react"
import { BehaviorSubject, fromEvent } from "rxjs"
import * as Rx from "rxjs"
import * as Ro from "rxjs/operators"
import { pipe } from "@mobily/ts-belt"

export type MouseTag =
  | "pointerdown"
  | "pointermove"
  | "pointerup"
  | "pointerleave"
export interface Drag {
  last: vec2
  origin: vec2
  current: vec2
  tag: MouseTag
  second: vec2
  button: number // 0=left, 1 = middle, 2 =right
}

export const useDragVec2 = () => {
  const drag = useMemo(
    () => new BehaviorSubject<Drag | undefined>(undefined),
    [],
  )

  const [move, setMove] = useState<vec2>()
  const [down, setDown] = useState<vec2>()
  const [up, setUp] = useState<vec2>()

  useEffect(() => {
    drag.next({
      current: down,
      origin: down,
      last: down,
      tag: "pointerdown",
    } as Drag)
  }, [down])
  useEffect(() => {
    const dValue = drag.value
    //     drag.next(undefined);
    if (dValue !== undefined) {
      drag.next({
        ...dValue,
        current: move,
        last: dValue!.current,
        tag: "pointermove",
      } as Drag)
    }
  }, [move])
  useEffect(() => {
    const dValue = drag.value
    if (dValue !== undefined) {
      drag.next({
        ...dValue,
        current: up,
        last: dValue!.current,
        tag: "pointerup",
      } as Drag)
      drag.next(undefined)
    }
  }, [up])
  return { drag, setMove, setDown, setUp }
}

export const move$ = (element: HTMLElement) =>
  (fromEvent(element, "pointermove") as Rx.Observable<MouseEvent>).pipe(
    Ro.map((x) => vec2.fromValues(x.clientX, x.clientY)),
  )
export function createDragContinuous(
  element: HTMLElement,
  isContinuous: boolean = false,
  clientWorld: () => mat4 | undefined = () => undefined,
) {
  const down$ = fromEvent(element, "pointerdown") as Rx.Observable<MouseEvent>
  const move$ = fromEvent(document, "pointermove") as Rx.Observable<MouseEvent>
  const up$ = fromEvent(
    document,
    "pointerup",
  ).pipe() as Rx.Observable<MouseEvent>
  const leave$ = fromEvent(
    document,
    "pointerleave",
  ) as Rx.Observable<MouseEvent>
  const cancel$ = Rx.merge(up$, leave$)

  const body$ = Rx.merge(down$, move$, cancel$)
  const singleDrag$ = body$.pipe(
    Ro.windowToggle(down$, () => cancel$),
    Ro.mergeAll(),
  )
  const continuouseDrag$ = down$.pipe(
    Ro.switchMap((d) => body$.pipe(Ro.startWith(d))),
  )

  const f$ = (isContinuous ? continuouseDrag$ : singleDrag$).pipe(
    Ro.scan(
      (acc: Drag, cur: MouseEvent) => ({
        origin:
          cur.type === "pointerdown"
            ? vec2.fromValues(cur.clientX, cur.clientY)
            : acc.origin,
        last:
          cur.type === "pointerdown"
            ? vec2.fromValues(cur.clientX, cur.clientY)
            : acc.current,
        tag: cur.type === "pointerleave" ? "pointerup" : (cur.type as MouseTag),
        current: vec2.fromValues(cur.clientX, cur.clientY),
        // clientToWorld: clientWorld,
        button: cur.type === "pointerdown" ? cur.button : acc.button,
        second:
          acc.tag === "pointerdown" && cur.type === "pointermove"
            ? vec2.fromValues(cur.clientX, cur.clientY)
            : acc.second,
        // last: acc.current,
      }),
      {
        origin: vec2.fromValues(0, 0),
        current: vec2.fromValues(0, 0),
        last: vec2.fromValues(0, 0),
        second: vec2.fromValues(0, 0),
        tag: "pointerdown",
        button: 0,
        // clientToWorld: () => mat4.create(),
      },
    ),
  )

  return f$
}

export const createDragByDown = (downClient: vec2): Rx.Observable<Drag> => {
  const cancel$ = Rx.merge(
    Rx.fromEvent<PointerEvent>(window, "pointerup"),
    Rx.fromEvent<PointerEvent>(window, "pointerleave"),
  )
  const body$ = pipe(
    Rx.merge(
      Rx.fromEvent<PointerEvent>(window, "pointermove").pipe(
        Ro.throttleTime(40),
      ),
      cancel$,
    ),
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
            acc.tag === "pointerdown" && cur.type === "pointermove"
              ? vec2.fromValues(cur.clientX, cur.clientY)
              : acc.second,
          button: cur.type === "pointerdown" ? cur.button : acc.button,
        }
        return r
      },
      {
        last: downClient,
        current: downClient,
        tag: "pointerdown" as MouseTag,
        origin: downClient,
        second: downClient,
        button: 0,
      },
    ),

    Ro.startWith({
      last: downClient,
      current: downClient,
      tag: "pointerdown" as MouseTag,
      origin: downClient,
      second: downClient,
      button: 0,
    }),
  )
  const last$ = body$.pipe(
    Ro.last(),
    Ro.map((x) => ({ ...x, tag: "pointerup" as MouseTag })),
  )
  return Rx.merge(body$, last$)
}

export const m3toM4 = (m3: mat3) => {
  const a = m3
  if (a.length < 8) {
    throw Error("m3 elments error: " + a.length)
  }
  const m4 = mat4.fromValues(
    a[0]!,
    a[1]!,
    a[2]!,
    0,
    a[3]!,
    a[4]!,
    a[5]!,
    0,
    0,
    0,
    a[8]!,
    0,
    a[6]!,
    a[7]!,
    0,
    1,
  )
  return m4
}

export function createContiuouseDrag(
  element: HTMLElement,
): Rx.Observable<Drag> {
  const down$ = Rx.fromEvent(element, "pointerdown").pipe(
    Ro.filter((x) => x.target === element),
  ) as Rx.Observable<MouseEvent>
  const move$ = Rx.fromEvent(window, "pointermove") as Rx.Observable<MouseEvent>
  const up$ = Rx.fromEvent(window, "pointerup") as Rx.Observable<MouseEvent>
  const leave$ = Rx.fromEvent(
    window,
    "pointerleave",
  ) as Rx.Observable<MouseEvent>
  const cancel$ = Rx.merge(up$, leave$)

  const b$ = (d: MouseEvent) =>
    Rx.merge(down$, move$, cancel$).pipe(
      Ro.scan(
        (acc: Drag, cur: MouseEvent) =>
          ({
            origin:
              cur.type === "pointerdown"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.origin,
            last:
              cur.type === "pointerdown"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.current,
            tag:
              cur.type === "pointerleave"
                ? "pointerup"
                : (cur.type as MouseTag),
            current: vec2.fromValues(cur.clientX, cur.clientY),
            second:
              acc.tag === "pointerdown" && cur.type === "pointermove"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.second,
            button: cur.type === "pointerdown" ? cur.button : acc.button,
          }) as Drag,
        {
          origin: vec2.fromValues(d.clientX, d.clientY),
          current: vec2.fromValues(d.clientX, d.clientY),
          last: vec2.fromValues(d.clientX, d.clientY),
          second: vec2.fromValues(d.clientX, d.clientY),
          tag: "pointerdown" as MouseTag,
          button: d.button,
        },
      ),
      Ro.startWith({
        origin: vec2.fromValues(d.clientX, d.clientY),
        current: vec2.fromValues(d.clientX, d.clientY),
        last: vec2.fromValues(d.clientX, d.clientY),
        second: vec2.fromValues(d.clientX, d.clientY),
        tag: "pointerdown" as MouseTag,
        button: d.button,
      }),
    )
  const body$ = down$.pipe(
    Ro.switchMap((d) => {
      const b = b$(d)
      // const last = b.pipe(
      //   Ro.last(),
      //   Ro.map((x) => ({ ...x, tag: "pointerup" as MouseTag }))
      // )
      return b
    }),
  )

  return body$
}

export function keyboard$(element: HTMLElement): Rx.Observable<KeyboardEvent> {
  return fromEvent<KeyboardEvent>(window, "keydown")
}
export function createSingleDrag(element: HTMLElement): Rx.Observable<Drag> {
  const down$ = Rx.fromEvent(element, "pointerdown").pipe(
    Ro.filter((x) => x.target === element),
  ) as Rx.Observable<MouseEvent>
  const move$ = Rx.fromEvent<MouseEvent>(element, "pointermove").pipe(
    Ro.throttleTime(40),
  ) as Rx.Observable<MouseEvent>
  const up$ = Rx.fromEvent(window, "pointerup") as Rx.Observable<MouseEvent>
  const leave$ = Rx.fromEvent(
    window,
    "pointerleave",
  ) as Rx.Observable<MouseEvent>
  const cancel$ = Rx.merge(up$, leave$)

  const b$ = (d: MouseEvent) =>
    Rx.merge(down$, move$, cancel$).pipe(
      Ro.takeUntil(cancel$),
      Ro.scan(
        (acc: Drag, cur: MouseEvent) =>
          ({
            origin:
              cur.type === "pointerdown"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.origin,
            last:
              cur.type === "pointerdown"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.current,
            tag:
              cur.type === "pointerleave"
                ? "pointerup"
                : (cur.type as MouseTag),
            current: vec2.fromValues(cur.clientX, cur.clientY),
            second:
              acc.tag === "pointerdown" && cur.type === "pointermove"
                ? vec2.fromValues(cur.clientX, cur.clientY)
                : acc.second,
            button: cur.type === "pointerdown" ? cur.button : acc.button,
          }) as Drag,
        {
          origin: vec2.fromValues(d.clientX, d.clientY),
          current: vec2.fromValues(d.clientX, d.clientY),
          last: vec2.fromValues(d.clientX, d.clientY),
          second: vec2.fromValues(d.clientX, d.clientY),
          tag: "pointerdown" as MouseTag,
          button: d.button,
        },
      ),
      Ro.startWith({
        origin: vec2.fromValues(d.clientX, d.clientY),
        current: vec2.fromValues(d.clientX, d.clientY),
        last: vec2.fromValues(d.clientX, d.clientY),
        second: vec2.fromValues(d.clientX, d.clientY),
        tag: "pointerdown" as MouseTag,
        button: d.button,
      }),
    )
  const body$ = down$.pipe(
    Ro.switchMap((d) => {
      const b = b$(d)
      const last = b.pipe(
        Ro.last(),
        Ro.map((x) => ({ ...x, tag: "pointerup" as MouseTag })),
      )
      return Rx.merge(b, last)
    }),
  )

  return body$
}
