import { HKT2, Kind2, semigroupoid$ } from ".";

export interface Category2$<F extends HKT2>
  extends semigroupoid$.Semigroupoid2$<F> {
  readonly id: <A>() => Kind2<F, A, A>;
}
