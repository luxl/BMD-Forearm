import {
  curry2,
  Endo,
  flip,
  HKT1,
  HKT2,
  id,
  pipe,
  strong$,
  tuple2,
  uncurry2,
} from "@chongming/fp";
import { shop } from "./internal";
import { optic } from ".";

// profunctor lens (optics)

// profunctor <-> functor
// functor
//   type level F： * -> *   F extends HKT1
//    : map f fa

export type Lens<S, T, A, B> = <P extends HKT2>(
  $: strong$.Strong2$<P>
) => optic.Optic<P, S, T, A, B>;

export type LensC<S, A> = Lens<S, S, A, A>;

export interface LensCK1<S> extends HKT1 {
  readonly R: LensC<S, this[0]>;
}

// constructor

export function build<S, T, A, B>(
  get: (s: S) => A,
  set: (s: S, b: B) => T
): Lens<S, T, A, B> {
  return ($) =>
    optic._optic((pab) =>
      $.dimap<S, [A, (b: B) => T], [B, (b: B) => T], T>(
        $.first(pab),
        (s) => [get(s), (b) => set(s, b)],
        ([b, f]) => f(b)
      )
    );
}

// deconstructor

export function unbuild<S, T, A, B, R>(
  t: Lens<S, T, A, B>,
  f: (get: (s: S) => A, set: (s: S, b: B) => T) => R
): R {
  const shop_: shop.Shop<A, B, A, B> = { get: id, set: () => id };
  return pipe(shop_)
    .then(t(shop.Strong<A, B>()))
    .then(({ get, set }) => f(get, uncurry2(set))).done;
}

export const match = flip(curry2(unbuild));

// combinator

export interface Fluent<S, T, A, B> {
  readonly done: Lens<S, T, A, B>;
  readonly then: <AA, BB>(t: Lens<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(l: Lens<S, T, A, B>): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(($) => pipe(l($)).then(optic.compose(next($))).done),
});

// values

export const tuple21 = <A, B>(): LensC<[A, B], A> =>
  build(
    ([a, _]) => a,
    ([_, b], a) => [a, b]
  );

export const tuple22 = <A, B>(): LensC<[A, B], B> =>
  build(
    ([_, b]) => b,
    ([a, _], b) => [a, b]
  );

export function prop<S>(): <K extends keyof S>(k: K) => LensC<S, S[K]> {
  return (k) =>
    build(
      (s) => s[k],
      (s, a) => ({ ...s, [k]: a })
    );
}

export const asEndo = <A>(): Lens<A, A, A, Endo<A>> =>
  build(id, (s, u) => u(s));

export const left =
  <L>() =>
  <S, T, A, B>(o: Lens<S, T, A, B>): Lens<[L, S], T, [L, A], B> => {
    return unbuild(o, (get, set) => {
      return build(
        ([l, s]) => tuple2(l, get(s)),
        ([_, s], b) => set(s, b)
      );
    });
  };
