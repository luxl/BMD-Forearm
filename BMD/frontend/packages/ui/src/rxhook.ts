import {
  Endo,
  id,
  Lazy,
  option,
  pipe,
  tuple2,
  Unit,
  unit,
} from "@chongming/fp";
import { affine, getOption, modify } from "@chongming/optics";
import { useCallback } from "react";
import { useState, useEffect, useMemo } from "react";
import {
  animationFrameScheduler,
  BehaviorSubject,
  EMPTY,
  filter,
  map,
  Observable,
  repeat,
  ReplaySubject,
  scheduled,
  Subject,
  windowToggle,
} from "rxjs";

export function useObservable<T, R>(
  q: Lazy<Observable<T>>,
  initial: Lazy<R>,
  select: (x: T) => R
): R {
  const [state, setState] = useState<R>(() => initial());
  useEffect(() => {
    setState(initial());
    const s = q().subscribe({
      next(x) {
        setState(select(x));
      },
      error(e) {
        console.error(e);
      },
    });
    return () => s.unsubscribe();
  }, [q]);
  return state;
}

/**
 * React的useState配合上Rx的推送
 *
 * 返回的Observable是带有Replay的，从而尽可能近似state的表现
 * 输入值`staticInitial`要求是静态的，和state的行为类似，
 * 更新`staticInitial`在一个组件的生命周期内无效。
 * 返回的三个值，`[state, update, state$]`中，
 * `update`和`state$`是静态的，行为类似`setState`，
 * 一个组件的生命周期内返回的都会是同一个引用。
 */
export function useStateObservable<T>(
  staticInitial: Lazy<T>
): [T, (u: Endo<T>) => void, Observable<T>] {
  const [state, setState] = useState(() => staticInitial());
  const [{ value, next, dispose }] = useState(() => {
    const s = new ReplaySubject<T>(1);
    return {
      value: s.asObservable(),
      next: (x: T) => s.next(x),
      dispose: () => s.complete(),
    };
  });
  useEffect(() => {
    next(state);
  }, [state]);
  useEffect(() => {
    return () => {
      dispose();
    };
  }, []);
  return [state, setState, value];
}

export function useQuery<T>(q: Lazy<Observable<T>>) {
  return useObservable<T, option.Option<T>>(q, option.none, option.some);
}

export function useOptionQuery<T>(
  q: Lazy<Observable<option.Option<T>>>
): option.Option<T> {
  return useObservable<option.Option<T>, option.Option<T>>(q, option.none, id);
}

export function useUnmount(): Observable<Unit> {
  const [{ s, o }, _] = useState(() => {
    const s = new Subject<Unit>();
    return {
      s: s,
      o: s.asObservable(),
    };
  });
  useEffect(() => {
    return () => {
      s.next(unit);
      s.complete();
    };
  }, []);
  return o;
}

export function useEvent<T>(): [Observable<T>, (x: T) => void] {
  const [result, _] = useState(() => {
    const s = new Subject<T>();
    return [s.asObservable(), (x: T) => s.next(x)] as [
      Observable<T>,
      (x: T) => void
    ];
  });
  return result;
}

export function useElementRef(): [
  HTMLDivElement | null,
  (el: HTMLDivElement | null) => void,
  Observable<HTMLDivElement | null>
] {
  const [el, setEl, el$] = useStateObservable<HTMLDivElement | null>(
    () => null
  );
  const setTile = useCallback((el: HTMLDivElement | null) => {
    setEl(() => el);
  }, []);
  return [el, setTile, el$];
}

export function useWebGL2RenderingContext(
  init?: (gl: WebGL2RenderingContext) => void
) {
  const [gl, setGl] = useState<WebGL2RenderingContext | null>(null);
  const setCanvas = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      const gl = canvas?.getContext("webgl2", {
        preserveDrawingBuffer: true,
        alpha: true,
        depth: true,
        stencil: true,
      });
      if (!gl) {
        console.error("failed to get webgl2 context");
        return;
      }
      if (init) {
        init(gl);
      }
      setGl(gl);
    },
    [setGl, init]
  );
  return tuple2(gl, setCanvas);
}

export function useDrawable<
  T extends {
    unsubscribe(): void;
  }
>(
  gl: WebGL2RenderingContext | null,
  f: (gl: WebGL2RenderingContext) => T
): T | null {
  const [state, setState] = useState<T | null>(null);
  useEffect(() => {
    if (!gl) {
      return () => {};
    }
    const d = f(gl);
    setState(d);
    return () => {
      d.unsubscribe();
    };
  }, [gl, f]);
  return state;
}
