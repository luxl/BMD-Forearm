import { createElement, Fragment, FC, ReactElement, useMemo } from "react";
import {
  choice$,
  curry3,
  either,
  Endo,
  functor$,
  HKT2,
  id,
  pipe,
  profunctor$,
  strong$,
  Unit,
} from "@chongming/fp";
import { useCallback } from "react";
import { lens } from "@chongming/optics";

export type ProComponent<S, E> = FC<{
  state: S;
  onEvent: (e: E) => void;
}>;

export type EndoUpdateEvent<T> = (u: Endo<T>) => void;

export interface ProComponentK2 extends HKT2 {
  readonly R: ProComponent<this[0], this[1]>;
}

export const ignoreEvent = <E>(_: E): void => {};

export const map =
  <S, A, B>(f: (a: A) => B) =>
  (C: ProComponent<S, A>): ProComponent<S, B> =>
  ({ state, onEvent }) =>
    C({ state, onEvent: (a) => onEvent(f(a)) });

export const rmap = map;

export const dimap =
  <SS, ES, SR, ER>(f: (sr: SR) => SS, g: (es: ES) => ER) =>
  (C: ProComponent<SS, ES>): ProComponent<SR, ER> =>
  ({ state, onEvent }) => {
    const s = useMemo(() => f(state), [f, state]);
    const e = useCallback((e) => onEvent(g(e)), [onEvent, g]);
    const v = useMemo(() => ({ state: s, onEvent: e }), [s, e]);
    return createElement(C, v);
  };

export const lmap =
  <E, A, B>(f: (a: B) => A) =>
  (C: ProComponent<A, E>): ProComponent<B, E> =>
    dimap(f, id)(C);

export const Profunctor: profunctor$.Profunctor2$<ProComponentK2> = {
  dimap: (C, f, g) => dimap(f, g)(C),
};

export const first =
  <A, B, R>(C: ProComponent<A, B>): ProComponent<[A, R], [B, R]> =>
  ({ state: [a, r], onEvent }) => {
    const v = useMemo(
      () => ({
        state: a,
        onEvent: (b: B) => onEvent([b, r]),
      }),
      [a, r, onEvent]
    );
    return createElement(C, v);
  };

export const second =
  <A, B, L>(C: ProComponent<A, B>): ProComponent<[L, A], [L, B]> =>
  ({ state: [l, a], onEvent }) => {
    const v = useMemo(
      () => ({
        state: a,
        onEvent: (b: B) => onEvent([l, b]),
      }),
      [a, l, onEvent]
    );
    return createElement(C, v);
  };

export const Strong: strong$.Strong2$<ProComponentK2> = {
  dimap: Profunctor.dimap,
  first,
  second,
};

export const left =
  <S, T, E>(
    C: ProComponent<S, T>
  ): ProComponent<either.Either<S, E>, either.Either<T, E>> =>
  ({ state, onEvent }) =>
    pipe(state)
      .then(either.swap)
      .then(
        either.map<S, ReactElement | null>(
          (s) =>
            C({
              state: s,
              onEvent: (b) => onEvent(either.left(b)),
            })
        )
      )
      .then(either.getOrElse<E, ReactElement | null>(_ => null)).done;

export const right =
  <S, T, E>(
    C: ProComponent<T, E>
  ): ProComponent<either.Either<S, T>, either.Either<S, E>> =>
  ({ state, onEvent }) =>
    pipe(state)
      .then(
        either.map<T,ReactElement | null>(
          (s) =>
            C({
              state: s,
              onEvent: (b) => onEvent(either.right(b)),
            })
        )
      )
      .then(either.getOrElse<S,ReactElement | null>(() => null)).done;

export const Choice: choice$.Choice2$<ProComponentK2> = {
  dimap: Profunctor.dimap,
  left,
  right,
};

/**
 * @deprecated The method should not be used
 */
export const asArray =
  <S, E>(key: (s: S) => string | number) =>
  (C: ProComponent<S, E>): ProComponent<S[], E> =>
  ({ state, onEvent }) => {
    return createElement(
      Fragment,
      {},
      state.map((s) => createElement(C, { state: s, onEvent, key: key(s) }))
    );
  };

export const mapLens =
  <S, T, A, B>(l: lens.Lens<S, T, A, B>) =>
  (C: ProComponent<A, B>): ProComponent<S, T> =>
    l(Strong)(C);
