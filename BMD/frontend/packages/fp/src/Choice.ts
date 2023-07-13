import { HKT2, Kind2, either, profunctor$ } from ".";

export interface Choice2$<F extends HKT2> extends profunctor$.Profunctor2$<F> {
  readonly left: <I, O, A>(
    pab: Kind2<F, I, O>
  ) => Kind2<F, either.Either<I, A>, either.Either<O, A>>;
  readonly right: <I, O, A>(
    pab: Kind2<F, I, O>
  ) => Kind2<F, either.Either<A, I>, either.Either<A, O>>;
}
