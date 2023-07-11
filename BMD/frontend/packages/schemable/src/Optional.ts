import {
  eq$,
  HKT1,
  Kind1,
  Lazy,
  mapToFalse,
  mapToTrue,
  option,
  pipe,
} from "@chongming/fp";
import { getOption, prism } from "@chongming/optics";
import { fake$ } from ".";

export interface Algebra11$<F extends HKT1, G extends HKT1> {
  readonly optional: <A>(
    x: Kind1<F, NonNullable<A>>
  ) => Kind1<G, option.Option<NonNullable<A>>>;
}

export const Eq: Algebra11$<eq$.Eq$K1, eq$.Eq$K1> = {
  optional: (item) => ({
    equals: (x, y) => {
      return option.unbuild(x, {
        Some: (vx) =>
          option.unbuild(y, {
            Some: (vy) => item.equals(vx, vy),
            None: mapToFalse as Lazy<boolean>,
          }),
        None: () =>
          option.unbuild(y, {
            Some: mapToFalse,
            None: mapToTrue,
          }),
      });
    },
  }),
};

export const PrismFromUnknown: Algebra11$<
  prism.FromUnknownK1,
  prism.FromUnknownK1
> = {
  optional: <A>(p: prism.FromUnknown<A>) =>
    prism.tryParsed(
      (x) =>
        pipe(x)
          .then(option.fromNullable)
          .then((v) =>
            option.unbuild<unknown, option.Option<option.Option<A>>>(v, {
              Some: (v_) =>
                pipe(getOption(p)(v_)).then(option.map(option.some)).done,
              None: () => option.some(option.none()),
            })
          ).done
    ),
};

export const Fake: Algebra11$<fake$.Fake$K1, fake$.Fake$K1> = {
  optional: (x) => ({
    sample: (spec) =>
      Math.random() >= spec.zeroRatio
        ? option.none()
        : option.some(x.sample(spec)),
  }),
};
