import { HKT2, profunctor$, fcompose, strong$ } from "@chongming/fp";

export interface Shop<A, B, S, T> {
  get: (s: S) => A;
  set: (s: S) => (b: B) => T;
}

export interface ShopK2<A, B> extends HKT2 {
  readonly R: Shop<A, B, this[0], this[1]>;
}

export const Profunctor = <A, B>(): profunctor$.Profunctor2$<ShopK2<A, B>> => ({
  dimap: ({ get, set }, f, g) => ({
    get: (s) => get(f(s)),
    set: (s) => (b) => g(set(f(s))(b)),
  }),
});

export const Strong = <A, B>(): strong$.Strong2$<ShopK2<A, B>> => ({
  dimap: Profunctor<A, B>().dimap,
  first: ({ get, set }) => ({
    get: ([s, _]) => get(s),
    set:
      ([s, c]) =>
      (b) =>
        [set(s)(b), c],
  }),
  second: ({ get, set }) => ({
    get: ([_, s]) => get(s),
    set:
      ([c, s]) =>
      (b) =>
        [c, set(s)(b)],
  }),
});
