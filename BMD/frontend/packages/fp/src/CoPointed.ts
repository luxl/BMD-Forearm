import { HKT1, Kind1 } from ".";

export interface CoPointed1$<F extends HKT1> {
  readonly extract: <A>(wa: Kind1<F, A>) => A;
}
