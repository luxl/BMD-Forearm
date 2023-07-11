import { choice$, either, HKT2, profunctor$ } from ".";

export type Tagged<A, B> = B;

export interface TaggedK2 extends HKT2 {
  readonly R: Tagged<this[0], this[1]>;
}

export const Profunctor: profunctor$.Profunctor2$<TaggedK2> = {
  dimap: (pab, _, g) => g(pab),
};

export const Choice: choice$.Choice2$<TaggedK2> = {
  dimap: Profunctor.dimap,
  left: either.left,
  right: either.right,
};
