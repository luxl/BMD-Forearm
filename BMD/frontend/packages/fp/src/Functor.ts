import { HKT1, Kind1, Product11K1, Constructor } from ".";
import { id } from "./core";

export interface Functor1$<F extends HKT1> {
  map<A, B>(f: (a: A) => B, fa: Kind1<F, A>): Kind1<F, B>;
}

export interface Compose11K1<F extends HKT1, G extends HKT1> extends HKT1 {
  readonly R: Kind1<F, Kind1<G, this[0]>>;
}

export type Compose11<F extends HKT1, G extends HKT1, A> = Kind1<
  Compose11K1<F, G>,
  A
>;

export const compose = <F extends HKT1, G extends HKT1>(
  F$: Functor1$<F>,
  G$: Functor1$<G>
): Functor1$<Compose11K1<F, G>> => ({
  map: (f, fga) => F$.map((ga) => G$.map(f, ga), fga),
});

export const product = <F extends HKT1, G extends HKT1>(
  F$: Functor1$<F>,
  G$: Functor1$<G>
): Functor1$<Product11K1<F, G>> => ({
  map: (f, [fa, ga]) => [F$.map(f, fa), G$.map(f, ga)],
});

export function FunctorMixin<F extends HKT1>(
  map: <A, B>(f: (a: A) => B, fa: Kind1<F, A>) => Kind1<F, B>
) {
  return <TBase extends Constructor>(Base: TBase) =>
    class extends Base implements Functor1$<F> {
      map<A, B>(f: (a: A) => B, fa: Kind1<F, A>): Kind1<F, B> {
        return map(f, fa);
      }
    };
}
