import { HKT1, Kind1, Lazy, functor$ } from ".";

export interface Alt1$<F extends HKT1> extends functor$.Functor1$<F> {
  readonly alt: <A>(fa: Kind1<F, A>, that: Lazy<Kind1<F, A>>) => Kind1<F, A>;
}
