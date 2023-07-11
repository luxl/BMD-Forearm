import { traversable$ } from "@chongming/foldable";
import {
  eq$,
  flipCurry,
  HKT1,
  Kind1,
  lattice$,
  Natural,
  NaturalTransformation11,
  Predicate,
  zero$,
} from "@chongming/fp";
import { array } from "..";
import { ReadonlyArrayK1 } from "../Array";

export interface Algebra1$<F extends HKT1, A>
  extends zero$.Zero$<Kind1<F, A>>,
    lattice$.Lattice$<Kind1<F, A>>,
    traversable$.Traversable1$<F> {
  readonly singleton: (x: A) => Kind1<F, A>;
  readonly difference: (a: Kind1<F, A>, b: Kind1<F, A>) => Kind1<F, A>;
  // deconstructors
  readonly size: (a: Kind1<F, A>) => Natural;
  readonly member: (x: A) => (s: Kind1<F, A>) => boolean;
  readonly subset: (a: Kind1<F, A>, b: Kind1<F, A>) => boolean;
}

export type SetOf<T> = T extends Algebra1$<infer F, infer A>
  ? Kind1<F, A>
  : never;

export type Program<A> = <F extends HKT1>($: Algebra1$<F, A>) => Kind1<F, A>;

export const Eq = <F extends HKT1, A>(
  $: Algebra1$<F, A>
): eq$.Eq$<Kind1<F, A>> => ({
  equals: (sa, sb) => $.subset(sa, sb) && $.subset(sb, sa),
});

// constructors
export const empty = <F extends HKT1, A>($: Algebra1$<F, A>): Kind1<F, A> =>
  $.zero;

export const singleton = <F extends HKT1, A>($: Algebra1$<F, A>) => $.singleton;

// deconstructors
export const size = <F extends HKT1, A>($: Algebra1$<F, A>) => $.size;
export const member = <F extends HKT1, A>($: Algebra1$<F, A>) => $.member;
export const isEmpty =
  <F extends HKT1, A>($: Algebra1$<F, A>) =>
  (s: Kind1<F, A>): boolean =>
    $.size(s) === 0;

// utilities

export const insert =
  <F extends HKT1, A>($: Algebra1$<F, A>) =>
  (x: A) =>
  (s: Kind1<F, A>): Kind1<F, A> =>
    $.join($.singleton(x), s);

export const remove =
  <F extends HKT1, A>($: Algebra1$<F, A>) =>
  (x: A) =>
  (s: Kind1<F, A>): Kind1<F, A> =>
    $.difference(s, $.singleton(x));

export const union = <F extends HKT1, A>($: Algebra1$<F, A>) =>
  flipCurry($.join);

export const intersection = <F extends HKT1, A>($: Algebra1$<F, A>) =>
  flipCurry($.meet);

export const difference = <F extends HKT1, A>($: Algebra1$<F, A>) =>
  $.difference;

export const subset = <F extends HKT1, A>($: Algebra1$<F, A>) => $.subset;

// interop

export const fromArray =
  <F extends HKT1, A>($: Algebra1$<F, A>) =>
  (values: readonly A[]) =>
    array.Foldable.foldl((s, a) => insert($)(a)(s), $.zero, values);

export const filter =
  <F extends HKT1, A>($: Algebra1$<F, A>) =>
  (p: Predicate<A>) =>
  (s: Kind1<F, A>): Kind1<F, A> => {
    return $.foldMap(
      {
        zero: $.zero,
        concat: $.join,
      },
      (a) => (p(a) ? $.singleton(a) : $.zero),
      s
    );
  };

export const toArray = <F extends HKT1, A>(
  $: Algebra1$<F, A>,
  s: Kind1<F, A>
): readonly A[] =>
  $.foldMap<A, readonly A[]>(
    { zero: array.empty(), concat: (fst, snd) => [...fst, ...snd] },
    (a) => [a],
    s
  );
