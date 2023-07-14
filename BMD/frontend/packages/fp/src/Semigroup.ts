import { HKT1 } from ".";

export interface Semigroup$<A> {
  readonly concat: (fst: A, snd: A) => A;
}

export interface Semigroup$K1 extends HKT1 {
  readonly R: Semigroup$<this[0]>;
}
