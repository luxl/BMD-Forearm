import { eq$, HKT1, Kind1, option, Natural, pipe } from "@chongming/fp";
import { get, lens, prism } from "@chongming/optics";
import { DateTime, Duration } from "luxon";
import { fake$, number$ } from ".";

export interface Algebra1$<F extends HKT1> {
  readonly datetime: Kind1<F, DateTime>;
  readonly age: Kind1<F, Natural>;
  readonly birthday: Kind1<F, DateTime>;
}

const EqDateTime: eq$.Eq$<DateTime> = {
  equals(x, y) {
    return x.toMillis() === y.toMillis();
  },
};

export const Eq: Algebra1$<eq$.Eq$K1> = {
  datetime: EqDateTime,
  age: number$.Eq.natural,
  birthday: EqDateTime,
};

export const PrismUnknownDateTime: prism.FromUnknown<DateTime> = prism.guarded(
  (x): x is DateTime => DateTime.isDateTime(x)
);

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = {
  datetime: PrismUnknownDateTime,
  age: number$.PrismFromUnknown.natural,
  birthday: PrismUnknownDateTime,
};

export const Fake: Algebra1$<fake$.Fake$K1> = {
  datetime: { sample: () => DateTime.now() },
  age: pipe(number$.Fake.natural).then(
    fake$.refine(option.fromPredicate((x) => x < 120))
  ).done,
  birthday: {
    sample: (spec) =>
      DateTime.now().minus(
        Duration.fromObject({ year: Fake.age.sample(spec) })
      ),
  },
};

// TODO: 正确的满足round trip law的实现
export const BirthdayAge: lens.LensC<DateTime, Natural> = lens.build(
  (s) => number$.floor(DateTime.now().diff(s, "year").years) as Natural,
  (s, a) => s.minus({ year: a - get(BirthdayAge)(s) })
);
