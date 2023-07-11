import { HKT2 } from ".";

export type Constant<A, B> = A;

export interface ConstantK2 extends HKT2 {
  readonly R: Constant<this[0], this[1]>;
}
