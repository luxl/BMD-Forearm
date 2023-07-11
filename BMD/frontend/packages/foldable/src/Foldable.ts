import {
  Endo,
  HKT1,
  id,
  Kind1,
  monoid$,
  NaturalTransformation11,
} from "@chongming/fp";

export interface Foldable1$<F extends HKT1> {
  readonly foldl: <A, B>(f: (a: B, b: A) => B, b: B, fa: Kind1<F, A>) => B;
  readonly foldr: <A, B>(f: (a: A, b: B) => B, b: B, fa: Kind1<F, A>) => B;
  readonly foldMap: <A, B>(
    $: monoid$.Monoid$<B>,
    f: (a: A) => B,
    fa: Kind1<F, A>
  ) => B;
}

export const curriedFoldMap =
  <F extends HKT1>(F$: Foldable1$<F>) =>
  <B>(M$: monoid$.Monoid$<B>) =>
  <A>(f: (a: A) => B) =>
  (fa: Kind1<F, A>): B =>
    F$.foldMap(M$, f, fa);

export function fromFoldL<F extends HKT1>(
  foldl: Foldable1$<F>["foldl"]
): Foldable1$<F> {
  const foldr: Foldable1$<F>["foldr"] = <A, B>(
    f: (a: A, b: B) => B,
    b: B,
    fa: Kind1<F, A>
  ): B => {
    const cps = foldl<A, (next: Endo<B>) => B>(
      (next, a) => {
        return (u) => next((b) => f(a, u(b)));
      },
      (f) => f(b),
      fa
    );
    return cps(id);
  };

  return {
    foldl,
    foldr,
    foldMap: ($, f, fa) => foldl((b, a) => $.concat(b, f(a)), $.zero, fa),
  };
}

export const coEta = <F extends HKT1, G extends HKT1>(
  G$: Foldable1$<G>,
  t: NaturalTransformation11<F, G>
): Foldable1$<F> => ({
  foldl: (f, b, fa) => G$.foldl(f, b, t(fa)),
  foldr: (f, b, fa) => G$.foldr(f, b, t(fa)),
  foldMap: ($, f, fa) => G$.foldMap($, f, t(fa)),
});

export const toArray =
  <F extends HKT1>($: Foldable1$<F>) =>
  <A>(fa: Kind1<F, A>): readonly A[] => {
    return $.foldl((xs, b) => [...xs, b], [] as A[], fa);
  };
