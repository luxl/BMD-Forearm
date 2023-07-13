import { HKT1, Kind1 } from ".";

export interface Zero$<A> {
  readonly zero: A;
}

export interface Zero$K1 extends HKT1 {
  readonly R: Zero$<this[0]>;
}

export interface Zero1$K1<F extends HKT1> extends HKT1 {
  readonly R: Zero$<Kind1<F, this[0]>>;
}
