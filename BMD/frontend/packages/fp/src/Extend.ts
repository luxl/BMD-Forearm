import { functor$, HKT1, Kind1 } from ".";

export interface Extend1$<W extends HKT1> extends functor$.Functor1$<W> {
  readonly extend: <A, B>(
    f: (wa: Kind1<W, A>) => B,
    wa: Kind1<W, A>
  ) => Kind1<W, B>;
}
