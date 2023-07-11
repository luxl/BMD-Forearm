import { eq$, option, Unit, unit, HKT1, Kind1, id } from "@chongming/fp";
import { prism } from "@chongming/optics";
import { fake$ } from ".";

export interface Algebra1$<F extends HKT1> {
  readonly unit: Kind1<F, Unit>;
}

export const Eq: Algebra1$<eq$.Eq$K1> = {
  unit: eq$.alwaysEq(),
};

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = {
  unit: prism.buildC((x) => option.some(unit), id),
};

export const Fake: Algebra1$<fake$.Fake$K1> = {
  unit: fake$.of(unit),
};
