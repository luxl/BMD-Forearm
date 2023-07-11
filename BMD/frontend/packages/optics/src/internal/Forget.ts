import {
  choice$,
  either,
  HKT2,
  HKT3,
  id,
  mapTo,
  monoid$,
  Partial3K2,
  profunctor$,
  strong$,
} from "@chongming/fp";

// same as UpStar (Constant a)
export type Forget<A, B, C> = (b: B) => A;

export interface ForgetK2<A> extends HKT2 {
  readonly R: Forget<A, this[0], this[1]>;
}

export const Profunctor = <A>(): profunctor$.Profunctor2$<ForgetK2<A>> => ({
  dimap: (pab, f, g) => (a) => pab(f(a)),
});

export const Strong = <A>(): strong$.Strong2$<ForgetK2<A>> => ({
  dimap: Profunctor<A>().dimap,
  first:
    (f) =>
    ([a, c]) =>
      f(a),
  second:
    (f) =>
    ([_, b]) =>
      f(b),
});

export const Choice = <E>(
  M$: monoid$.Monoid$<E>
): choice$.Choice2$<ForgetK2<E>> => ({
  dimap: Profunctor<E>().dimap,
  left:
    <I, O, T>(
      itoe: Forget<E, I, O>
    ): Forget<E, either.Either<I, T>, either.Either<O, T>> =>
    (eit) =>
      either.unbuild<I, T, E>(eit, {
        Left: itoe,
        Right: mapTo(M$.zero),
      }),
  right:
    <I, O, T>(
      itoe: Forget<E, I, O>
    ): Forget<E, either.Either<T, I>, either.Either<T, O>> =>
    (eit) =>
      either.unbuild<T, I, E>(eit, {
        Left: mapTo(M$.zero),
        Right: itoe,
      }),
});
