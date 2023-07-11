import { heyting$, HKT1, id, Kind1, monoid$ } from "@chongming/fp";
import { foldable$ } from "@chongming/foldable";

export const Heyting: heyting$.Heyting$<boolean> = {
  false: false,
  true: true,
  not: (x) => !x,
  conj: (a, b) => a && b,
  dist: (a, b) => a || b,
  implies: (a, b) => !a || (a && b),
};

export const AndMonoid: monoid$.Monoid$<boolean> = {
  zero: true,
  concat: (fst, snd) => fst && snd,
};

export const OrMonoid: monoid$.Monoid$<boolean> = {
  zero: false,
  concat: (fst, snd) => fst || snd,
};

export const any =
  <F extends HKT1>($: foldable$.Foldable1$<F>) =>
  (fa: Kind1<F, boolean>): boolean =>
    $.foldMap(OrMonoid, id, fa);

export const all =
  <F extends HKT1>($: foldable$.Foldable1$<F>) =>
  (fa: Kind1<F, boolean>): boolean =>
    $.foldMap(AndMonoid, id, fa);
