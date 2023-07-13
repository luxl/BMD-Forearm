import { curry3, HKT1, Kind1, Product11K1, functor$, Constructor } from ".";

export interface Apply1$<F extends HKT1> extends functor$.Functor1$<F> {
  ap<A, B>(fab: Kind1<F, (a: A) => B>, fa: Kind1<F, A>): Kind1<F, B>;
  readonly lift2: <A, B, C>(
    f: (a: A, b: B) => C,
    fa: Kind1<F, A>,
    fb: Kind1<F, B>
  ) => Kind1<F, C>;
}

export function ApplyMixinFromAp<F extends HKT1>(
  ap: <A, B>(fab: Kind1<F, (a: A) => B>, fa: Kind1<F, A>) => Kind1<F, B>
) {
  return <TBase extends Constructor<functor$.Functor1$<F>>>(Base: TBase) =>
    class extends Base implements Apply1$<F> {
      ap<A, B>(fab: Kind1<F, (a: A) => B>, fa: Kind1<F, A>): Kind1<F, B> {
        return ap(fab, fa);
      }
      lift2<A, B, C>(
        f: (a: A, b: B) => C,
        fa: Kind1<F, A>,
        fb: Kind1<F, B>
      ): Kind1<F, C> {
        return this.ap(
          this.map((a: A) => (b: B) => f(a, b), fa),
          fb
        );
      }
    };
}

export const fromAp = <F extends HKT1>(
  F$: functor$.Functor1$<F>,
  ap: <A, B>(fab: Kind1<F, (a: A) => B>, fa: Kind1<F, A>) => Kind1<F, B>
): Apply1$<F> => ({
  map: F$.map,
  ap,
  lift2: <A, B, C>(
    f: (a: A, b: B) => C,
    fa: Kind1<F, A>,
    fb: Kind1<F, B>
  ): Kind1<F, C> =>
    ap(
      F$.map((a: A) => (b: B) => f(a, b), fa),
      fb
    ),
});

export const fromLift2 = <F extends HKT1>(
  F$: functor$.Functor1$<F>,
  lift2: <A, B, C>(
    f: (a: A, b: B) => C,
    fa: Kind1<F, A>,
    fb: Kind1<F, B>
  ) => Kind1<F, C>
): Apply1$<F> => ({
  map: F$.map,
  ap: (fab, fa) => lift2((f, a) => f(a), fab, fa),
  lift2,
});

export const lift2 = <F extends HKT1>($: Apply1$<F>) => $.lift2;
export const lift3 =
  <F extends HKT1>($: Apply1$<F>) =>
  <A, B, C, D>(
    f: (a: A, b: B, c: C) => D,
    fa: Kind1<F, A>,
    fb: Kind1<F, B>,
    fc: Kind1<F, C>
  ): Kind1<F, D> =>
    $.ap($.ap($.map(curry3(f), fa), fb), fc);

export const product = <F extends HKT1, G extends HKT1>(
  F$: Apply1$<F>,
  G$: Apply1$<G>
): Apply1$<Product11K1<F, G>> =>
  fromAp(product(F$, G$), ([fab, gab], [fa, ga]) => [
    F$.ap(fab, fa),
    G$.ap(gab, ga),
  ]);

export interface Fluent1<F extends HKT1, A extends unknown[]> {
  readonly then: <B>(x: Kind1<F, B>) => Fluent1<F, [...A, B]>;
  readonly with: <R>(f: (...args: A) => R) => Kind1<F, R>;
}

export interface ApplyBuilder1<F extends HKT1> {
  <A>(x: Kind1<F, A>): Fluent1<F, [A]>;
}

const build = <F extends HKT1, A extends unknown[]>(
  $: Apply1$<F>,
  v: Kind1<F, A>
): Fluent1<F, A> => ({
  then: (x) => then($)(v, x),
  with: (f) => $.map((a) => f(...a), v),
});

const then =
  <F extends HKT1>($: Apply1$<F>) =>
  <A extends unknown[], B>(
    xs: Kind1<F, A>,
    x: Kind1<F, B>
  ): Fluent1<F, [...A, B]> => {
    const v: Kind1<F, [...A, B]> = $.ap(
      $.map((vs) => (b: B) => [...vs, b], xs),
      x
    );
    return build($, v);
  };

export const makeZip1 =
  <F extends HKT1>($: Apply1$<F>): ApplyBuilder1<F> =>
  (x) => {
    const v = $.map((a) => {
      const r: [typeof a] = [a];
      return r;
    }, x);
    return build($, v);
  };
