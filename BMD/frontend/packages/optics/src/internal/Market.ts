import { choice$, either, HKT2, pipe, profunctor$ } from "@chongming/fp";

export interface Market<A, B, S, T> {
  readonly a: (b: B) => T;
  readonly b: (s: S) => either.Either<T, A>;
}
interface MarketK2<A, B> extends HKT2 {
  readonly R: Market<A, B, this[0], this[1]>;
}

export const Profunctor = <A, B>(): profunctor$.Profunctor2$<
  MarketK2<A, B>
> => ({
  dimap: ({ a, b }, f, g) => ({
    a: (x) => g(a(x)),
    b: (x) => pipe(b(f(x))).then(either.mapLeft(g)).done,
  }),
});

// export const Choice = <A, B>(): choice$.Choice2$<MarketK2<A, B>> => ({
//   dimap: Profunctor<A, B>().dimap,
//   left: ({ a: x, b: y }) => ({
//     a: (b) => either.left(x(b)),
//     b: (e) =>
//       either.unbuild(e, {
//         Left: (v) => pipe(y(v)).then(either.mapLeft(either.left)).done,
//         Right: (v) => either.left(either.right(v)),
//       }),
//   }),
//   right: ({ a: x, b: y }) => ({
//     a: (v) => either.right(x(v)),
//     b: (e) =>
//       either.unbuild(e, {
//         Left: (a) => either.left(either.left(a)),
//         Right: (v) => pipe(y(v)).then(either.mapLeft(either.right)).done,
//       }),
//   }),
// });
