import { HKT1, Kind1, Product11K1 } from ".";

export interface CoFunctor1$<F extends HKT1> {
  comap: <A, B>(f: (a: B) => A, fa: Kind1<F, A>) => Kind1<F, B>;
}

export const product = <F extends HKT1, G extends HKT1>(
  F$: CoFunctor1$<F>,
  G$: CoFunctor1$<G>
): CoFunctor1$<Product11K1<F, G>> => ({
  comap: (f, [fa, ga]) => [F$.comap(f, fa), G$.comap(f, ga)],
});
