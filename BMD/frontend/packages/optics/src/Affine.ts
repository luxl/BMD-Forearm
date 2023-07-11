import {
  choice$,
  HKT2,
  strong$,
  either,
  pipe,
  tuple2,
  id,
  option,
  HKT1,
} from "@chongming/fp";
import { optic } from ".";
import { stall, strongChoice } from "./internal";

export type Affine<S, T, A, B> = <P extends HKT2>(
  $: strongChoice.StrongChoice2$<P>
) => optic.Optic<P, S, T, A, B>;

export type AffineC<S, A> = Affine<S, S, A, A>;

export interface AffineCK1<S> extends HKT1 {
  readonly R: AffineC<S, this[0]>;
}

export function build<S, T, A, B>(
  parse: (s: S) => either.Either<T, A>,
  set: (s: S, b: B) => T
): Affine<S, T, A, B> {
  return <P extends HKT2>($: strongChoice.StrongChoice2$<P>) =>
    optic._optic<P, S, T, A, B>(
      (pab) =>
        pipe(pab)
          .then((p) => $.right<A, B, T>(p))
          .then((p) =>
            $.second<(b: B) => T, either.Either<T, A>, either.Either<T, B>>(p)
          )
          .then((p) =>
            $.dimap<
              S,
              [(b: B) => T, either.Either<T, A>],
              [(b: B) => T, either.Either<T, B>],
              T
            >(
              p,
              (s: S) => tuple2((b) => set(s, b), parse(s)),
              ([b, f]) =>
                either.unbuild<T, B, T>(f, {
                  Left: id,
                  Right: b,
                })
            )
          ).done
    );
}

export function unbuild<S, T, A, B, R>(
  l: Affine<S, T, A, B>,
  f: (p: (s: S) => either.Either<T, A>, s: (s: S, b: B) => T) => R
): R {
  const s: stall.Stall<A, B, A, B> = {
    u: (_, b) => b,
    p: (s) => either.right(s),
  };
  const v = l(stall.StrongChoice<A, B>())(s);
  return f(v.p, v.u);
}

export function buildC<S, A>(
  parse: (s: S) => option.Option<A>,
  set: (s: S, b: A) => S
): Affine<S, S, A, A> {
  return build(
    (s) =>
      pipe(s)
        .then(parse)
        .then(option.toEither(() => s)).done,
    (s, a) => set(s, a)
  );
}

export interface Fluent<S, T, A, B> {
  readonly done: Affine<S, T, A, B>;
  readonly then: <AA, BB>(t: Affine<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(
  l: Affine<S, T, A, B>
): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(($) => pipe(l($)).then(optic.compose(next($))).done),
});

export const attach = <S, T, A, B, U, V>(
  l1: Affine<S, T, A, B>,
  l2: Affine<S, T, U, V>
): Affine<S, T, [A, U], B> =>
  build(
    (s) => {
      const ea = unbuild(l1, (p, _) => p(s));
      const eu = unbuild(l2, (p, _) => p(s));
      return either.unbuild(ea, {
        Left: (t) => either.left(t),
        Right: (a) =>
          either.unbuild(eu, {
            Left: (t) => either.left(t),
            Right: (u) => either.right(tuple2(a, u)),
          }),
      });
    },
    (s, b) => unbuild(l1, (_, set) => set(s, b))
  );
