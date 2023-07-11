import {
  eq$,
  heyting$,
  HKT1,
  Kind1,
  NaturalTransformation11,
  ord$,
  Partial2K1,
} from "@chongming/fp";
import { iso, prism } from "@chongming/optics";
import { fake$ } from ".";

export interface Algebra1$<F extends HKT1> {
  readonly false: Kind1<F, false>;
  readonly true: Kind1<F, true>;
  readonly boolean: Kind1<F, boolean>;
}

const OrdBoolean: ord$.Ord$<boolean> = {
  compare: (x, y) => {
    if (x) {
      return y ? ord$.EQ : ord$.GT;
    } else {
      return y ? ord$.LT : ord$.EQ;
    }
  },
};

export const Ord: Algebra1$<ord$.Ord$K1> = {
  false: OrdBoolean,
  true: OrdBoolean,
  boolean: OrdBoolean,
};

export const Eq: Algebra1$<eq$.Eq$K1> = {
  false: eq$.strictEq(),
  true: eq$.strictEq(),
  boolean: eq$.strictEq(),
};

export const eta = <F extends HKT1, G extends HKT1>(
  t: NaturalTransformation11<F, G>,
  $: Algebra1$<F>
): Algebra1$<G> => ({
  false: t($.false),
  true: t($.true),
  boolean: t($.boolean),
});

export const PrismFromBoolean: Algebra1$<Partial2K1<prism.PrismCK2, boolean>> =
  {
    false: prism.guarded((x): x is false => x),
    true: prism.guarded((x): x is true => x),
    boolean: iso.same(),
  };

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = eta(
  (p) => prism.pipe$(prism.boolean).then(p).done,
  PrismFromBoolean
);

export const Fake: Algebra1$<fake$.Fake$K1> = {
  boolean: fake$.choose([true, false]),
  true: fake$.of<true>(true),
  false: fake$.of<false>(false),
};
