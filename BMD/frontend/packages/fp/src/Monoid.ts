import { HKT1, semigroup$, zero$ } from ".";

export interface Monoid$<A> extends zero$.Zero$<A>, semigroup$.Semigroup$<A> {}
export interface Monoid$K1 extends HKT1 {
  readonly R: Monoid$<this[0]>;
}
