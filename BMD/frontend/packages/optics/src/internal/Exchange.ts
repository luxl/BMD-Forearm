import { functor$, HKT1, HKT2, profunctor$ } from "@chongming/fp";

export interface Exchange<A, B, S, T> {
  to: (s: S) => A;
  from: (b: B) => T;
}

export interface ExchangeK1<A, B, S> extends HKT1 {
  readonly R: Exchange<A, B, S, this[0]>;
}

export interface ExchangeK2<A, B> extends HKT2 {
  readonly R: Exchange<A, B, this[0], this[1]>;
}

export const Functor = <A, B, S>(): functor$.Functor1$<
  ExchangeK1<A, B, S>
> => ({
  map: (f, { to, from }) => ({
    to,
    from: (b) => f(from(b)),
  }),
});

export const Profunctor = <A, B>(): profunctor$.Profunctor2$<
  ExchangeK2<A, B>
> => ({
  dimap: ({ from, to }, f, g) => ({
    to: (a) => to(f(a)),
    from: (b) => g(from(b)),
  }),
});
