import { heyting$ } from ".";

// https://pursuit.purescript.org/packages/purescript-prelude/5.0.1/docs/Data.BooleanAlgebra
export interface Boolean$<A> extends heyting$.Heyting$<A> {
  readonly false: A;
  readonly true: A;
  readonly not: (a: A) => A;
  readonly conj: (a: A, b: A) => A;
  readonly dist: (a: A, b: A) => A;
  readonly implies: (a: A, b: A) => A;
  readonly and: (a: A, b: A) => A;
  readonly or: (a: A, b: A) => A;
}
