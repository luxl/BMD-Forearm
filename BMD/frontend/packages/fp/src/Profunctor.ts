import { id, HKT2, Kind2, Product22K2 } from ".";

export interface Profunctor2$<P extends HKT2> {
  dimap: <A, B, C, D>(
    pab: Kind2<P, B, C>,
    f: (a: A) => B,
    g: (c: C) => D
  ) => Kind2<P, A, D>;
}

export const lmap =
  <P extends HKT2>($: Profunctor2$<P>) =>
  <A, B>(f: (a: A) => B) =>
  <C>(pab: Kind2<P, B, C>): Kind2<P, A, C> =>
    $.dimap(pab, f, id);

export const rmap =
  <P extends HKT2>($: Profunctor2$<P>) =>
  <B, C>(g: (a: B) => C) =>
  <A>(pab: Kind2<P, A, B>): Kind2<P, A, C> =>
    $.dimap(pab, id, g);

export const product = <F extends HKT2, G extends HKT2>(
  F$: Profunctor2$<F>,
  G$: Profunctor2$<G>
): Profunctor2$<Product22K2<F, G>> => ({
  dimap: ([fab, gab], f, g) => [F$.dimap(fab, f, g), G$.dimap(gab, f, g)],
});
