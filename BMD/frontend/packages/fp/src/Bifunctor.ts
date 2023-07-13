import { HKT2, Kind2 } from ".";

export interface Bifunctor11$<F extends HKT2> {
  bimap: <A, B, C, D>(
    fc: Kind2<F, A, C>,
    f: (a: A) => B,
    g: (c: C) => D
  ) => Kind2<F, C, D>;
}
