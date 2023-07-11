import { id, option, pipe } from "@chongming/fp";
import { using } from "@chongming/rxweb";
import {
  Observable,
  switchMap,
  map,
  animationFrameScheduler,
  observeOn,
  mergeMap,
  sampleTime,
  auditTime,
  of,
  repeat,
  interval,
  withLatestFrom,
} from "rxjs";

export interface RenderableValue {
  render$(
    effect$: <T>(
      state$: Observable<T>,
      render: (gl: WebGL2RenderingContext, state: T) => void
    ) => Observable<() => void>
  ): Observable<() => void>;
  unsubscribe(): void;
}

export type RenderEffect = () => void;
export interface Renderable {
  (gl: WebGL2RenderingContext): Observable<RenderEffect>;
}

export function makeRenderable<T>(
  init: (gl: WebGL2RenderingContext) => {
    unsubscribe: () => void;
    render: (gl: WebGL2RenderingContext, state: T) => void;
  }
): (state$: Observable<T>) => Renderable {
  return (state$) => (gl) => {
    return using(
      () => init(gl),
      ({ render }) => pipe(state$).then(map((s) => () => render(gl, s))).done
    );
  };
}

function sampleAll<T>(
  source: Observable<Observable<T>>
): Observable<readonly T[]> {
  return new Observable((observer) => {
    let current: { key: Observable<T>; value: option.Option<T> }[] = [];
    let isSourceComplete = false;
    const s = source.subscribe({
      next: (x$) => {
        current.push({ key: x$, value: option.none() });
        x$.subscribe({
          next(v) {
            current = current.map((x) => {
              if (x.key === x$) {
                return { key: x$, value: option.some(v) };
              } else {
                return x;
              }
            });
            observer.next(
              current.flatMap(({ value }) =>
                option.unbuild(value, {
                  Some: (v) => [v],
                  None: () => [],
                })
              )
            );
          },
          error(e) {
            observer.error(e);
          },
          complete() {
            if (current.length === 0 && isSourceComplete) {
              observer.complete();
            }
          },
        });
      },
      error(e) {
        observer.error(e);
      },
      complete() {
        isSourceComplete = true;
      },
    });
    return () => s.unsubscribe();
  });
}
export function renderEffect$(
  gl$$: Observable<Observable<WebGL2RenderingContext>>,
  entities: Observable<Renderable>
): Observable<RenderEffect> {
  const samples = interval(16);
  return pipe(gl$$)
    .then(switchMap(id))
    .then(
      (gl$) =>
        pipe(gl$).then(
          mergeMap((gl) => {
            gl.enable(gl.SCISSOR_TEST);
            return pipe(samples)
              .then(
                withLatestFrom(
                  pipe(entities)
                    .then(map((e) => e(gl)))
                    .then(sampleAll).done
                )
              )
              .then(
                map(([, es]) => () => {
                  const cr = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
                  gl.canvas.width = cr.width;
                  gl.canvas.height = cr.height;
                  for (const r of es) {
                    r();
                  }
                })
              ).done;
          })
        ).done
    )
    .then(observeOn(animationFrameScheduler)).done;
}

export function subscribeRenderEffect(
  gl$$: Observable<Observable<WebGL2RenderingContext>>,
  re$: Observable<Renderable>
): () => void {
  const e$ = renderEffect$(gl$$, re$);
  const s = e$.subscribe({
    next(e) {
      e();
    },
    error(e) {
      console.error(e);
    },
    complete() {
      console.log("end of context");
    },
  });
  return () => s.unsubscribe();
}
