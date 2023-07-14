import { coFunctor$, HKT1, identity$, Kind1, mapTo, monoid$ } from ".";

export type Ordering = -1 | 0 | 1; // LE | EQ | GT
export const LT: Ordering = -1;
export const EQ: Ordering = 0;
export const GT: Ordering = 1;

export interface Ord1$<F extends HKT1, A> {
  readonly compare: (x: Kind1<F, A>, y: Kind1<F, A>) => Kind1<F, -1 | 0 | 1>;
}

export interface Ord1$K1<F extends HKT1> extends HKT1 {
  readonly R: Ord1$<F, this[0]>;
}

// export interface Ord$K1 extends HKT1 {
//   readonly R: Ord$<this[0]>;
// }
export type Ord$K1 = Ord1$K1<identity$.IdentityK1>;

// export interface Ord$<A> {
//   readonly compare: (x: A, y: A) => -1 | 0 | 1;
// }
export type Ord$<A> = Kind1<Ord$K1, A>;

export const reverse = <A>($: Ord$<A>): Ord$<A> => ({
  compare: (x, y) => {
    const c = $.compare(x, y);
    if (c < 0) {
      return 1;
    }
    if (c > 0) {
      return -1;
    }
    return 0;
  },
});

export const CoFunctor: coFunctor$.CoFunctor1$<Ord$K1> = {
  comap: (f, fa) => ({
    compare: (bx, by) => fa.compare(f(bx), f(by)),
  }),
};

export const alwaysEq = <A>(): Ord$<A> => ({
  compare: mapTo(0),
});

export const Monoid = <A>(): monoid$.Monoid$<Ord$<A>> => ({
  zero: alwaysEq(),
  concat: (fst, snd) => ({
    compare: (x, y) => {
      const fstR = fst.compare(x, y);
      if (fstR === EQ) {
        return snd.compare(x, y);
      } else {
        return fstR;
      }
    },
  }),
});

export const concat =
  <A>(snd: Ord$<A>) =>
  (fst: Ord$<A>): Ord$<A> =>
    Monoid<A>().concat(fst, snd);

export function monotone<A, B>($: Ord$<A>, f: (a: B) => A): Ord$<B> {
  return {
    compare(x, y) {
      return $.compare(f(x), f(y));
    },
  };
}
