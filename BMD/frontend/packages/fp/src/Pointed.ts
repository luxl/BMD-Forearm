import { HKT1, Kind1, Product11K1, Constructor } from ".";

export interface Pointed1$<F extends HKT1> {
  of<A>(a: A): Kind1<F, A>;
}

export const product = <F extends HKT1, G extends HKT1>(
  F$: Pointed1$<F>,
  G$: Pointed1$<G>
): Pointed1$<Product11K1<F, G>> => ({
  of: (a) => [F$.of(a), G$.of(a)],
});

export function PointedMixin<F extends HKT1>(of: <A>(a: A) => Kind1<F, A>) {
  return <TBase extends Constructor>(Base: TBase) =>
    class extends Base implements Pointed1$<F> {
      of<A>(a: A): Kind1<F, A> {
        return of(a);
      }
    };
}
