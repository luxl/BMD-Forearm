import {
  constant$,
  eq$,
  HKT1,
  Kind1,
  monoid$,
  NaturalTransformation11,
  option,
  Partial2K1,
  pipe,
  semigroup$,
  Unit,
  unit,
  zero$,
} from "@chongming/fp";
import { array as A, boolean as B } from "@chongming/builtins";
import { getOption, prism } from "@chongming/optics";
import { fake$, number$ } from ".";

export interface Algebra11$<F extends HKT1, G extends HKT1> {
  readonly array: <A>(item: Kind1<F, A>) => Kind1<G, readonly A[]>;
}

export const eta = <F extends HKT1, G extends HKT1, H extends HKT1>(
  t: NaturalTransformation11<G, H>,
  $: Algebra11$<F, G>
): Algebra11$<F, H> => ({
  array: (fa) => t($.array(fa)),
});

export const coEta = <F extends HKT1, G extends HKT1, H extends HKT1>(
  t: NaturalTransformation11<F, G>,
  $: Algebra11$<G, H>
): Algebra11$<F, H> => ({
  array: (fa) => $.array(t(fa)),
});

export type Program<A> = <F extends HKT1>($: Algebra11$<F, F>) => Kind1<F, A>;
export const code = <A>(p: Program<A>): Program<A> => p;

export interface ProgramK1 extends HKT1 {
  readonly R: Program<this[0]>;
}

export const $: Algebra11$<ProgramK1, ProgramK1> = {
  array: (item) => ($) => $.array(item($)),
};

export const Zero: Algebra11$<
  Partial2K1<constant$.ConstantK2, Unit>,
  zero$.Zero$K1
> = {
  array: <A>(): zero$.Zero$<readonly A[]> => ({
    zero: A.empty(),
  }),
};

export const Semigroup: Algebra11$<
  Partial2K1<constant$.ConstantK2, Unit>,
  semigroup$.Semigroup$K1
> = {
  array: () => ({ concat: (fst, snd) => fst.concat(snd) }),
};

export const Monoid: Algebra11$<
  Partial2K1<constant$.ConstantK2, Unit>,
  monoid$.Monoid$K1
> = {
  array: <A>() => ({
    zero: Zero.array<A>(unit).zero,
    concat: Semigroup.array<A>(unit).concat,
  }),
};

export const Eq: Algebra11$<eq$.Eq$K1, eq$.Eq$K1> = {
  array: <A>(eqA: eq$.Eq$<A>): eq$.Eq$<ReadonlyArray<A>> => ({
    equals: (xs, ys) => {
      if (xs.length !== ys.length) {
        return false;
      }
      for (let i = 0; i < xs.length; i++) {
        if (!eqA.equals(xs[i]!, ys[i]!)) {
          return false;
        }
      }
      return true;
    },
  }),
};

export const PrismFromUnknown: Algebra11$<
  prism.FromUnknownK1,
  prism.FromUnknownK1
> = {
  array: <A>(p: prism.FromUnknown<A>) =>
    prism.pipe$(prism.array).then(
      prism.guarded(
        (xs): xs is readonly A[] =>
          pipe(xs)
            .then(A.map((a) => getOption(p)(a)))
            .then(A.map(option.isSome))
            .then(B.all(A.Foldable)).done
      )
    ).done,
};

export const Fake: Algebra11$<fake$.Fake$K1, fake$.Fake$K1> = {
  array: (item) => ({
    sample: (spec) =>
      A.makeBy(() => item.sample(spec))(
        number$.ceil(Math.random() * spec.maxArraySize)
      ),
  }),
};
