import { HKT1, Kind1, option, pipe, unit, Unit } from "@chongming/fp";
import { S$, schema$ } from "@chongming/schemable";
import { Observable, defer, of } from "rxjs";
import { switchMap, map } from "rxjs/operators";

export function rxfetch(
  input: RequestInfo,
  init?: RequestInit
): Observable<Response> {
  return defer(() => fetch(input, init));
}

export const get = (url: string): Observable<Response> => {
  return defer(() => fetch(url, { method: "GET" }));
};

export const post = (url: string, body: string): Observable<Response> => {
  return defer(() =>
    fetch(url, {
      method: "POST",
      body: body,
    })
  );
};

export const json = <T>(r$: Observable<Response>): Observable<T> =>
  pipe(r$).then(switchMap((r) => r.json())).done;

export const text = (r$: Observable<Response>): Observable<string> =>
  pipe(r$).then(switchMap((r) => r.text())).done;

interface HTTPContentAlgebra<F extends HKT1> {
  readonly empty: Kind1<F, Unit>;
  readonly json: <A>(s: schema$.Program<A>) => Kind1<F, A>;
}

type HTTPContentProgram<A> = <F extends HKT1>(
  $: HTTPContentAlgebra<F>
) => Kind1<F, A>;

interface HTTPContentProgramK1 extends HKT1 {
  readonly R: HTTPContentProgram<this[0]>;
}

export const H$: HTTPContentAlgebra<HTTPContentProgramK1> = {
  empty: ($) => $.empty,
  json: (s) => ($) => $.json(s),
};

interface HTTPResponseContentK1 extends HKT1 {
  readonly R: (r: Response) => Observable<this[0]>;
}

const HTTPResponseContent: HTTPContentAlgebra<HTTPResponseContentK1> = {
  empty: () => of(unit),
  json: (s) => (r) =>
    pipe(defer(() => r.json())).then(
      map((x) => {
        return x as schema$.TypeOf<typeof s>;
      })
    ).done,
};

type JSONAPIMethod = "POST" | "GET" | "PUT" | "DELETE";
export interface JSONAPI<V, I, O> {
  readonly routerVariablesSchema: schema$.Program<V>;
  readonly requestSchema: schema$.Program<I>;
  readonly responseSchema: HTTPContentProgram<O>;
  readonly exec: (router: V, request: I) => Observable<O>;
  readonly buildUrl: (v: V) => string;
  readonly method: JSONAPIMethod;
}

export function makeJSONAPI<V, I, O>(
  method: JSONAPIMethod,
  V$: schema$.Program<V>,
  buildUrl: (v: V) => string,
  I$: schema$.Program<I>,
  O$: HTTPContentProgram<O>
): JSONAPI<V, I, O> {
  return {
    requestSchema: I$,
    responseSchema: O$,
    routerVariablesSchema: V$,
    buildUrl,
    method,
    exec: (v, i) => {
      // TODO: add input validation here
      return pipe(
        rxfetch(buildUrl(v), {
          method,
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(i),
        })
      )
        .then(switchMap((r) => O$(HTTPResponseContent)(r)))
        .then(
          map((x) => {
            // TODO: add output validation here
            return x as O;
          })
        ).done;
    },
  };
}
