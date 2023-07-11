import { array as A, boolean as B } from "@chongming/builtins";
import { ReadonlyArrayK1 } from "@chongming/builtins/dist/Array";
import { eq$, HKT1, Kind1, Partial2K1, pipe } from "@chongming/fp";
import { prism } from "@chongming/optics";
import { array$, fake$ } from ".";

export interface Algebra1$<S extends HKT1> {
  readonly literalBoolean: <A extends readonly [boolean, ...Array<boolean>]>(
    ...values: A
  ) => Kind1<S, A[number]>;
  readonly literalNumber: <A extends readonly [number, ...Array<number>]>(
    ...values: A
  ) => Kind1<S, A[number]>;
  readonly literalString: <A extends readonly [string, ...Array<string>]>(
    ...values: A
  ) => Kind1<S, A[number]>;
}

export const Eq: Algebra1$<eq$.Eq$K1> = {
  literalBoolean: () => eq$.strictEq(),
  literalNumber: () => eq$.strictEq(),
  literalString: () => eq$.strictEq(),
};

export const PrismFromUnknown: Algebra1$<Partial2K1<prism.PrismCK2, unknown>> =
  {
    literalBoolean: <A extends readonly [boolean, ...Array<boolean>]>(
      ...values: A
    ) =>
      prism.pipe$(prism.boolean).then(
        prism.filtered((s) => {
          return pipe(values)
            .then(A.map((v) => v === s))
            .then(B.any(A.Foldable)).done;
        })
      ).done,
    literalNumber: <A extends readonly [number, ...Array<number>]>(
      ...values: A
    ) =>
      prism.pipe$(prism.number).then(
        prism.filtered((s) => {
          return pipe(values)
            .then(A.map((v) => v === s))
            .then(B.any(A.Foldable)).done;
        })
      ).done,
    literalString: <A extends readonly [string, ...Array<string>]>(
      ...values: A
    ) =>
      prism.pipe$(prism.string).then(
        prism.filtered((s) => {
          return pipe(values)
            .then(A.map((v) => v === s))
            .then(B.any(A.Foldable)).done;
        })
      ).done,
  };

export const Fake: Algebra1$<fake$.Fake$K1> = {
  literalBoolean: (...values) => fake$.choose(values),
  literalString: (...values) => fake$.choose(values),
  literalNumber: (...values) => fake$.choose(values),
};

export const Values: Algebra1$<ReadonlyArrayK1> = {
  literalBoolean: (...values) => values,
  literalString: (...values) => values,
  literalNumber: (...values) => values,
};
