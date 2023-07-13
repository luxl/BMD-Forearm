import { HKT1 } from ".";

// https://pursuit.purescript.org/packages/purescript-prelude/3.0.0/docs/Data.HeytingAlgebra#t:HeytingAlgebra
export interface Heyting$<A> {
  readonly false: A;
  readonly true: A;
  readonly not: (a: A) => A;
  readonly conj: (a: A, b: A) => A;
  readonly dist: (a: A, b: A) => A;
  readonly implies: (a: A, b: A) => A;
}

export interface Heyting$K1 extends HKT1 {
  readonly R: Heyting$<this[0]>;
}
