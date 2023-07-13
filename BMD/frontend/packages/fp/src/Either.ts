import {
  HKT2,
  Partial2K1,
  pointed$,
  functor$,
  Unit,
  id,
  TagKey,
  apply$,
} from ".";

export interface EitherU<L, R> {
  readonly Left: L;
  readonly Right: R;
}

export type Either<L, R> =
  | {
      readonly [TagKey]: "Left";
      readonly value: L;
    }
  | {
      readonly [TagKey]: "Right";
      readonly value: R;
    };

export const left = <L, R = never>(value: L): Either<L, R> => ({
  [TagKey]: "Left",
  value,
});
export const right = <L, R>(value: R): Either<L, R> => ({
  [TagKey]: "Right",
  value,
});

export interface EitherUK2 extends HKT2 {
  readonly R: EitherU<this[0], this[1]>;
}

export interface EitherK2 extends HKT2 {
  readonly R: Either<this[0], this[1]>;
}
// export type Either<L, R> = Kind2<EitherK2, L, R>;

// constructors

// deconstructors
export function unbuild<L, R, T>(
  e: Either<L, R>,
  p: {
    Left: (l: L) => T;
    Right: (r: R) => T;
  }
): T {
  switch (e._tag) {
    case "Left":
      return p.Left(e.value);
    case "Right":
      return p.Right(e.value);
  }
}

export const toUnion = <A>(e: Either<A, A>): A =>
  unbuild(e, {
    Left: id,
    Right: id,
  });

export const getOrElse =
  <L, R>(x: (_: L) => R) =>
  (e: Either<L, R>): R =>
    unbuild<L, R, R>(e, {
      Left: x,
      Right: (value) => value,
    });

// combinatros

export const swap = <L, R>(e: Either<L, R>): Either<R, L> =>
  unbuild<L, R, Either<R, L>>(e, {
    Left: (value) => right<R, L>(value),
    Right: (value) => left<R, L>(value),
  });

export const mapLeft =
  <A, B, R>(f: (a: A) => B) =>
  (e: Either<A, R>): Either<B, R> =>
    unbuild<A, R, Either<B, R>>(e, {
      Left: (value) => left<B, R>(f(value)),
      Right: (value) => right<B, R>(value),
    });

// export const match = <L, R, T>(
//   {
//     Left,
//     Right,
//   }: {
//     readonly Left: (v: { value: L }) => T;
//     readonly Right: (v: { value: R }) => T;
//   },
//   e: Either<L, R>
// ): T => {
//   switch (e._tag) {
//     case "Left":
//       return Left(e);
//     case "Right":
//       return Right(e);
//   }
// };

export const Functor = <L>(): functor$.Functor1$<Partial2K1<EitherK2, L>> => ({
  map: <A, B>(f: (a: A) => B, fa: Either<L, A>): Either<L, B> =>
    unbuild(fa, {
      Left: (value: L) => left<L, B>(value),
      Right: (value: A) => right<L, B>(f(value)),
    }),
});

export const map =
  <A, B>(f: (a: A) => B) =>
  <L>(e: Either<L, A>): Either<L, B> =>
    Functor<L>().map(f, e);

export const Pointed = <L>(): pointed$.Pointed1$<Partial2K1<EitherK2, L>> => ({
  of: <R>(x: R) => right<L, R>(x),
});
