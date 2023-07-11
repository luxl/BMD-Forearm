import { HKT1, mapTo, coFunctor$, monoid$ } from ".";

export interface Eq$<A> {
  readonly equals: (x: A, y: A) => boolean;
}

export interface Eq$K1 extends HKT1 {
  readonly R: Eq$<this[0]>;
}

export const strictEq = <A>(): Eq$<A> => ({ equals: (x, y) => x === y });
export const alwaysEq = <A>(): Eq$<A> => ({ equals: mapTo(true) });
export const neverEq = <A>(): Eq$<A> => ({ equals: mapTo(false) });

export const CoFunctor: coFunctor$.CoFunctor1$<Eq$K1> = {
  comap: (f, fa) => ({
    equals: (bx, by) => fa.equals(f(bx), f(by)),
  }),
};

export const Monoid = <A>(): monoid$.Monoid$<Eq$<A>> => ({
  zero: alwaysEq(),
  concat: (fst, snd) => ({
    equals: (x, y) => fst.equals(x, y) && snd.equals(x, y),
  }),
});
