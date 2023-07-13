import { vec2 } from "gl-matrix";
import * as Rx from "rxjs";
import * as Ro from "rxjs/operators";

type MouseTag = "mousedown" | "mousemove" | "mouseup";
export interface Drag {
  last: vec2;
  origin: vec2;
  second: vec2;
  current: vec2;
  tag: MouseTag;
}
export function createDrag2(element: HTMLElement) {
  const down$ = Rx.fromEvent(element, "mousedown").pipe(
    Ro.filter((x) => x.target === element)
  ) as Rx.Observable<MouseEvent>;
  const move$ = Rx.fromEvent(element, "mousemove") as Rx.Observable<MouseEvent>;
  const up$ = Rx.fromEvent(
    element,
    "mouseup"
  ).pipe() as Rx.Observable<MouseEvent>;
  const leave$ = Rx.fromEvent(
    element,
    "mouseleave"
  ) as Rx.Observable<MouseEvent>;

  // const cancel = cancel$ === undefined ? Rx.merge(up$, leave$) : cancel$;
  const cancel$ = Rx.merge(up$, leave$);

  const body$ = Rx.merge(down$, move$, cancel$);
  const singleDrag$ = body$.pipe(
    Ro.windowToggle(down$, () => cancel$),
    Ro.mergeAll()
  );

  const f$ = singleDrag$.pipe(
    Ro.scan(
      (
        acc: {
          origin: vec2;
          current: vec2;
          last: vec2;
          tag: string;
        },
        cur: MouseEvent
      ) => ({
        origin:
          cur.type === "mousedown"
            ? vec2.fromValues(cur.clientX, cur.clientY)
            : acc.origin,
        last:
          cur.type === "mousedown"
            ? vec2.fromValues(cur.clientX, cur.clientY)
            : acc.current,
        tag: cur.type === "mouseleave" ? "mouseleave" : cur.type,
        current: vec2.fromValues(cur.clientX, cur.clientY),
        // last: acc.current,
      }),
      {
        origin: vec2.fromValues(0, 0),
        current: vec2.fromValues(0, 0),
        last: vec2.fromValues(0, 0),
        tag: "mousedown",
      }
    )
    // )
    // )
  );

  return f$;
}
import { pipe } from "@mobily/ts-belt";
import { fromEvent, map, scan, takeUntil } from "rxjs";

export const drag = (downClient: vec2) =>
  pipe(
    fromEvent<PointerEvent>(window, "mousemove"),
    takeUntil(fromEvent(window, "mouseup")),
    map((e) => vec2.fromValues(e.clientX, e.clientY)),
    scan(
      (acc: { last: vec2; current: vec2 }, cur: vec2) => {
        const r = { last: acc.current, current: cur };
        return r;
      },
      { last: downClient, current: downClient }
    )
  );

export const drag2 = (downClient: vec2): Rx.Observable<Drag> =>
  pipe(
    fromEvent<PointerEvent>(window, "mousemove"),
    takeUntil(fromEvent(window, "mouseup")),
    scan(
      (
        acc: {
          last: vec2;
          current: vec2;
          tag: MouseTag;
          second: vec2;
        },
        cur: PointerEvent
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
        };
        return r;
      },
      {
        last: downClient,
        current: downClient,
        tag: "mousedown" as MouseTag,
        origin: downClient,
        second: downClient,
      }
    ),
    Ro.startWith({
      last: downClient,
      current: downClient,
      tag: "mousedown" as MouseTag,
      origin: downClient,
      second: downClient,
    })
  );
