import { eq$, HKT1, Kind1, Partial2K1, option, pipe } from "@chongming/fp";
import { prism, coGet, getOption } from "@chongming/optics";
import { fake$ } from ".";

export interface Algebra11$<F extends HKT1, G extends HKT1> {
  readonly null: Kind1<G, null | undefined>;
  readonly nullable: <A>(
    item: Kind1<F, NonNullable<A>>
  ) => Kind1<G, A | null | undefined>;
}

export const Eq: Algebra11$<eq$.Eq$K1, eq$.Eq$K1> = {
  null: eq$.strictEq(),
  nullable: (eq_) => ({
    equals(x, y) {
      if (x == null) {
        if (y == null) {
          return true;
        } else {
          return false;
        }
      } else {
        if (y == null) {
          return false;
        } else {
          return eq_.equals(
            x as NonNullable<typeof x>,
            y as NonNullable<typeof y>
          );
        }
      }
    },
  }),
};

export const PrismFromUnknown: Algebra11$<
  prism.FromUnknownK1,
  prism.FromUnknownK1
> = {
  null: prism.nullable,
  nullable: <A>(
    p: prism.FromUnknown<NonNullable<A>>
  ): prism.FromUnknown<A | null | undefined> =>
    prism.buildC(
      (s) => {
        if (s == null) {
          return option.some<A | null | undefined>(s);
        } else {
          return getOption(p)(s);
        }
      },
      (b) =>
        pipe(b)
          .then(option.fromNullable)
          .then(option.map(coGet(p)))
          .then(option.getOrElse(() => b as unknown)).done
    ),
};

export const Fake: Algebra11$<fake$.Fake$K1, fake$.Fake$K1> = {
  null: { sample: () => null },
  nullable: (f) => ({
    sample: (spec) => (Math.random() > spec.zeroRatio ? f.sample(spec) : null),
  }),
};
