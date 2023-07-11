import {
  choice$,
  either,
  HKT2,
  pipe,
  profunctor$,
  strong$,
  tuple2,
} from "@chongming/fp";
import { strongChoice } from ".";

export interface Stall<A, B, S, T> {
  readonly p: (s: S) => either.Either<T, A>;
  readonly u: (s: S, b: B) => T;
}
export interface StallK2<A, B> extends HKT2 {
  readonly R: Stall<A, B, this[0], this[1]>;
}

export const Profunctor = <A, B>(): profunctor$.Profunctor2$<
  StallK2<A, B>
> => ({
  dimap: (sabbc, ab, cd) => ({
    p: (a) => {
      const eca = sabbc.p(ab(a));
      return either.unbuild(eca, {
        Left: (c) => either.left(cd(c)),
        Right: (a) => either.right(a),
      });
    },
    u: (a, b) => cd(sabbc.u(ab(a), b)),
  }),
});

export const Strong = <A, B>(): strong$.Strong2$<StallK2<A, B>> => ({
  dimap: Profunctor<A, B>().dimap,
  first: (sabab) => ({
    p: ([a, c]) =>
      pipe(sabab.p(a)).then(either.mapLeft((b) => tuple2(b, c))).done,
    u: ([a, c], b) => tuple2(sabab.u(a, b), c),
  }),
  second: (sabbc) => ({
    p: ([a, b]) =>
      pipe(sabbc.p(b)).then(either.mapLeft((c) => tuple2(a, c))).done,
    u: ([a, b0], b1) => tuple2(a, sabbc.u(b0, b1)),
  }),
});

export const Choice = <A, B>(): choice$.Choice2$<StallK2<A, B>> => ({
  dimap: Profunctor<A, B>().dimap,
  left: ({ u, p }) => ({
    u: (e, b) =>
      either.unbuild(e, {
        Left: (s) => either.left(u(s, b)),
        Right: (x) => either.right(x),
      }),
    p: (e) =>
      either.unbuild(e, {
        Left: (s) => pipe(p(s)).then(either.mapLeft(either.left)).done,
        Right: (x) => either.left(either.right(x)),
      }),
  }),
  right: ({ u, p }) => ({
    u: (e, b) =>
      either.unbuild(e, {
        Left: (x) => either.left(x),
        Right: (s) => either.right(u(s, b)),
      }),
    p: (e) =>
      either.unbuild(e, {
        Left: (x) => either.left(either.left(x)),
        Right: (s) =>
          either.unbuild(p(s), {
            Left: (o) => either.left(either.right(o)),
            Right: (x) => either.right(x),
          }),
      }),
  }),
});

export const StrongChoice = <A, B>(): strongChoice.StrongChoice2$<
  StallK2<A, B>
> => ({
  ...Strong(),
  ...Choice(),
});
