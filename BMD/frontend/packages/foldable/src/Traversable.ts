import {
  applicative$,
  functor$,
  HKT1,
  id,
  Kind1,
  NaturalTransformation11,
} from "@chongming/fp";
import { Foldable1$ } from "./Foldable";

export interface Traversable1$<T extends HKT1>
  extends Foldable1$<T>,
    functor$.Functor1$<T> {
  readonly traverse: <M extends HKT1, A, B>(
    $: applicative$.Applicative1$<M>,
    f: (a: A) => Kind1<M, B>,
    ta: Kind1<T, A>
  ) => Kind1<M, Kind1<T, B>>;
  readonly sequence: <M extends HKT1, A>(
    $: applicative$.Applicative1$<M>,
    tma: Kind1<T, Kind1<M, A>>
  ) => Kind1<M, Kind1<T, A>>;
}

export const fromSequence = <T extends HKT1>(
  Fu$: functor$.Functor1$<T>,
  Fo$: Foldable1$<T>,
  sequence: <M extends HKT1, A>(
    $: applicative$.Applicative1$<M>,
    tma: Kind1<T, Kind1<M, A>>
  ) => Kind1<M, Kind1<T, A>>
): Traversable1$<T> => ({
  map: Fu$.map,
  foldl: Fo$.foldl,
  foldr: Fo$.foldr,
  foldMap: Fo$.foldMap,
  sequence,
  traverse: ($, f, ta) => sequence($, Fu$.map(f, ta)),
});

export const fromTraverse = <T extends HKT1>(
  Fu$: functor$.Functor1$<T>,
  Fo$: Foldable1$<T>,
  traverse: <M extends HKT1, A, B>(
    $: applicative$.Applicative1$<M>,
    f: (a: A) => Kind1<M, B>,
    ta: Kind1<T, A>
  ) => Kind1<M, Kind1<T, B>>
): Traversable1$<T> => ({
  map: Fu$.map,
  foldl: Fo$.foldl,
  foldr: Fo$.foldr,
  foldMap: Fo$.foldMap,
  sequence: ($, tma) => traverse($, id, tma),
  traverse,
});

export const coEta = <F extends HKT1, G extends HKT1>(
  G$: Traversable1$<G>,
  t: NaturalTransformation11<F, G>
): Traversable1$<F> => ({
  map: (f, fa) => G$.map(f, t(fa)),
  foldl: (f, b, fa) => G$.foldl(f, b, t(fa)),
  foldr: (f, b, fa) => G$.foldr(f, b, t(fa)),
  foldMap: ($, f, fa) => G$.foldMap($, f, t(fa)),
  sequence: ($, tma) => G$.sequence($, t(tma)),
  traverse: ($, f, ta) => G$.traverse($, f, t(ta)),
});
