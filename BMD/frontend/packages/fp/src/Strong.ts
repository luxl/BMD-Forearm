import { HKT2, Kind2, profunctor$ } from ".";

export interface Strong2$<F extends HKT2> extends profunctor$.Profunctor2$<F> {
  readonly first: <A, B, C>(pab: Kind2<F, A, B>) => Kind2<F, [A, C], [B, C]>;
  readonly second: <A, B, C>(pab: Kind2<F, B, C>) => Kind2<F, [A, B], [A, C]>;
}
