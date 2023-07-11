import {
  eq$,
  HKT1,
  Kind1,
  Partial2K1,
  pipe,
  Integer,
  Natural,
  Positive,
  NaturalTransformation11,
  Real,
  ord$,
} from "@chongming/fp";
import { coGet, getOption, iso, lens, prism } from "@chongming/optics";
import { PrismCK2 } from "@chongming/optics/dist/Prism";
import { fake$, tagsum$ } from ".";
export { Real, Natural, Integer, Positive } from "@chongming/fp";

export type Negative = number & { readonly Negative: void };
export type NonNegative = Positive | 0;
export type Even = Integer & { readonly Even: void };
export type Odd = Integer & { readonly Odd: void };

export const Nat = {
  zero: 0 as 0 & Natural & NonNegative & Even,
  one: 1 as 1 & Natural & NonNegative & Positive & Odd,
  isZero: (x: Natural) => x === 0,
  succ: (x: Natural): Natural => (x + 1) as Natural,
  div: (x: Natural, y: Natural): Natural => floor(y / x) as Natural,
  mod: (x: Natural, y: Natural): Natural => (x % y) as Natural,
};

export interface Algebra1$<F extends HKT1> {
  readonly real: Kind1<F, Real>;
  readonly zero: Kind1<F, 0>;
  readonly one: Kind1<F, 1>;
  readonly integer: Kind1<F, Integer>;
  readonly positive: Kind1<F, Positive>;
  readonly negative: Kind1<F, Negative>;
  readonly nonNegative: Kind1<F, NonNegative>;
  readonly natural: Kind1<F, Natural>;
  readonly even: Kind1<F, Even>;
  readonly odd: Kind1<F, Odd>;
  readonly number: Kind1<F, number>;
}

export type Program<A> = <F extends HKT1>($: Algebra1$<F>) => Kind1<F, A>;
export const make = <A>(p: Program<A>): Program<A> => p;

export interface ProgramK1 extends HKT1 {
  readonly R: Program<this[0]>;
}

export const $: Algebra1$<ProgramK1> = {
  real: ($) => $.real,
  zero: ($) => $.zero,
  one: ($) => $.one,
  integer: ($) => $.integer,
  positive: ($) => $.positive,
  negative: ($) => $.negative,
  nonNegative: ($) => $.nonNegative,
  natural: ($) => $.natural,
  even: ($) => $.even,
  odd: ($) => $.odd,
  number: ($) => $.number,
};

// constructors
export const eta = <F extends HKT1, G extends HKT1>(
  t: NaturalTransformation11<F, G>,
  $: Algebra1$<F>
): Algebra1$<G> => ({
  real: t($.real),
  zero: t($.zero),
  one: t($.one),
  integer: t($.integer),
  positive: t($.positive),
  natural: t($.natural),
  negative: t($.negative),
  nonNegative: t($.nonNegative),
  even: t($.even),
  odd: t($.odd),
  number: t($.number),
});

export const of = <F extends HKT1>(
  value: tagsum$.FieldUnion<Algebra1$<F>>
): Algebra1$<F> => ({
  real: value,
  zero: value,
  one: value,
  integer: value,
  positive: value,
  natural: value,
  negative: value,
  nonNegative: value,
  even: value,
  odd: value,
  number: value,
});

export const OrdNumber: ord$.Ord$<number> = {
  compare(x, y) {
    if (x < y) {
      return ord$.LT;
    }
    if (x > y) {
      return ord$.GT;
    }
    return ord$.EQ;
  },
};

// utils

export const floor = (x: number): Integer => {
  return Math.floor(x) as Integer;
};

export const ceil = (x: number): Integer => {
  return Math.ceil(x) as Integer;
};

export const abs = (x: number): NonNegative => {
  return Math.abs(x) as NonNegative;
};

export const optics = {
  abs: lens.build<number, number, NonNegative, NonNegative>(abs, (s, b) =>
    s >= 0 ? b : -b
  ),
};

export function negate(x: Positive): Negative;
export function negate(x: Negative): Positive;
export function negate(x: Negative | Positive): Positive | Negative {
  return -x as Positive | Negative;
}

// instances

export const Eq: Algebra1$<eq$.Eq$K1> = of({
  equals: (x: number, y: number) => x === y,
});

export const Ord: Algebra1$<ord$.Ord$K1> = of(OrdNumber);

export const PrismFromNumber: Algebra1$<Partial2K1<prism.PrismCK2, number>> = {
  real: prism.guarded(
    (n: number): n is Real => !Number.isNaN(n) && Number.isFinite(n)
  ),
  zero: prism.guarded((n: number): n is 0 => n === 0),
  one: prism.guarded((n: number): n is 1 => n === 1),
  integer: prism.guarded((n: number): n is Integer => Number.isInteger(n)),
  positive: prism.guarded((n: number): n is Positive => n > 0),
  negative: prism.guarded((n: number): n is Negative => n < 0),
  nonNegative: prism.guarded((n: number): n is NonNegative => n >= 0),
  natural: prism.guarded(
    (n: number): n is Natural => n >= 0 && Number.isInteger(n)
  ),
  even: prism.guarded((n: number): n is Even => n % 2 === 0),
  odd: prism.guarded((n: number): n is Odd => n % 2 === 0),
  number: iso.same(),
};

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = eta(
  (p) => prism.pipe$(prism.number).then(p).done,
  PrismFromNumber
);

export const PrismFromString: Algebra1$<Partial2K1<PrismCK2, string>> = eta(
  <A>(p: prism.PrismC<number, A>) => {
    return prism.buildC<string, A>(
      (s) => getOption(p)(parseFloat(s)),
      (b) => coGet(p)(b).toString()
    );
  },
  PrismFromNumber
);

export const Fake: Algebra1$<fake$.Fake$K1> = (() => {
  const integer = pipe(fake$.number).then(fake$.map(ceil)).done;
  const nonNegative = fake$.Functor.map(abs, fake$.number);
  const positive = fake$.refine(getOption(PrismFromNumber.positive))(
    nonNegative
  );

  const $: Algebra1$<fake$.Fake$K1> = {
    real: fake$.refine(getOption(PrismFromNumber.real))(fake$.number),
    zero: fake$.of(0),
    one: fake$.of(1),
    integer,
    positive,
    natural: fake$.Functor.map((x) => {
      return floor(abs(x)) as Natural;
    }, fake$.number),
    negative: fake$.Functor.map((x) => {
      return negate(x);
    }, positive),
    nonNegative: fake$.Functor.map(abs, fake$.number),
    even: fake$.refine(getOption(PrismFromNumber.even))(integer),
    odd: fake$.refine(getOption(PrismFromNumber.odd))(integer),
    number: fake$.number,
  };
  return $;
})();
