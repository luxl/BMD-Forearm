import { curry2, flipCurry, option, functor$, HKT1 } from "@chongming/fp";
import { TryParse } from "@chongming/optics";

export interface FakeSpec {
  readonly zeroRatio: number;
  readonly maxNumber: number;
  readonly maxArraySize: number;
}

export const DefaultSpec: FakeSpec = {
  zeroRatio: 0.25,
  maxNumber: 65536,
  maxArraySize: 64,
};

export interface Fake$<A> {
  sample(spec: FakeSpec): A;
}

export interface Fake$K1 extends HKT1 {
  readonly R: Fake$<this[0]>;
}

export const number: Fake$<number> = {
  sample: ({ maxNumber }) => Math.random() * maxNumber - maxNumber / 2,
};

export const of = <A>(x: A): Fake$<A> => ({ sample: () => x });

export const Functor: functor$.Functor1$<Fake$K1> = {
  map: (f, fa) => ({
    sample: (spec) => f(fa.sample(spec)),
  }),
};

export const map = curry2(Functor.map);

export const choose = <A>(values: readonly A[]): Fake$<A> => ({
  sample: () =>
    values[
      Math.min(Math.floor(Math.random() * values.length), values.length - 1)
    ]!,
});

export const refine =
  <A, B>(r: TryParse<A, B>) =>
  (base: Fake$<A>): Fake$<B> => ({
    sample: (spec): B => {
      const v = base.sample(spec);
      return option.unbuild(r(v), {
        Some: (value) => value,
        None: () => refine(r)(base).sample(spec),
      });
    },
  });
