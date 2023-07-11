import {
  Lazy,
  mapToFalse,
  mapToTrue,
  eq$,
  HKT1,
  Kind1,
  Partial2K1,
  unit,
  option,
  FnTargetK1,
  TagKey,
  Unit,
  zero$,
  either,
  pipe,
} from "@chongming/fp";
import { affine, lens, prism } from "@chongming/optics";
import {
  boolean$,
  literal$,
  nullable$,
  number$,
  array$,
  string$,
  struct$,
  tagsum$,
  time$,
  unit$,
  optional$,
  fake$,
} from ".";
import * as uuid from "uuid";
import { DateTime } from "luxon";

export interface Algebra1$<F extends HKT1>
  extends nullable$.Algebra11$<F, F>,
    optional$.Algebra11$<F, F>,
    boolean$.Algebra1$<F>,
    number$.Algebra1$<F>,
    literal$.Algebra1$<F>,
    string$.Algebra1$<F>,
    struct$.Algebra11$<F, F>,
    array$.Algebra11$<F, F>,
    struct$.Algebra11$<F, F>,
    tagsum$.Algebra11$<F, tagsum$.InvokeByTagSum1K1<F>>,
    time$.Algebra1$<F>,
    unit$.Algebra1$<F> {}

export interface Program<A> {
  _TypeLevelHackDoNotUse?: A;
  <F extends HKT1>($: Algebra1$<F>): Kind1<F, A>;
}

export type TypeOf<P> = P extends Program<infer A> ? A : never;

export const make = <A>(P: Program<A>): Program<A> => P;

export interface ProgramK1 extends HKT1 {
  readonly R: Program<this[0]>;
}

export const Eq: Algebra1$<eq$.Eq$K1> = {
  ...nullable$.Eq,
  ...boolean$.Eq,
  ...number$.Eq,
  ...string$.Eq,
  ...literal$.Eq,
  ...struct$.Eq,
  ...array$.Eq,
  ...struct$.Eq,
  ...tagsum$.Eq,
  ...time$.Eq,
  ...unit$.Eq,
  optional: (item) => ({
    equals(x, y) {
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

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = {
  ...nullable$.PrismFromUnknown,
  ...optional$.PrismFromUnknown,
  ...boolean$.PrismFromUnknown,
  ...number$.PrismFromUnknown,
  ...literal$.PrismFromUnknown,
  ...string$.PrismFromUnknown,
  ...array$.PrismFromUnknown,
  ...struct$.PrismFromUnknown,
  ...tagsum$.PrismFromUnknown,
  ...time$.PrismFromUnknown,
  ...unit$.PrismFromUnknown,
};

export const Fake: Algebra1$<fake$.Fake$K1> = {
  ...nullable$.Fake,
  ...optional$.Fake,
  ...boolean$.Fake,
  ...number$.Fake,
  ...literal$.Fake,
  ...string$.Fake,
  ...array$.Fake,
  ...struct$.Fake,
  ...tagsum$.Fake,
  ...time$.Fake,
  ...unit$.Fake,
};

export const $: Algebra1$<ProgramK1> = {
  null: ($) => $.null,
  nullable: (item) => ($) => $.nullable(item($)),
  true: ($) => $.true,
  false: ($) => $.false,
  boolean: ($) => $.boolean,
  zero: ($) => $.zero,
  one: ($) => $.one,
  real: ($) => $.real,
  integer: ($) => $.integer,
  positive: ($) => $.positive,
  negative: ($) => $.negative,
  nonNegative: ($) => $.nonNegative,
  natural: ($) => $.natural,
  even: ($) => $.even,
  odd: ($) => $.odd,
  number: ($) => $.number,
  uuid: ($) => $.uuid,
  timestampISO8601: ($) => $.timestampISO8601,
  string: ($) => $.string,
  array: (item) => ($) => $.array(item($)),
  struct: (props) => ($) => $.struct(struct$.eta(props, (p) => p($))),
  literalBoolean:
    (...values) =>
    ($) =>
      $.literalBoolean(...values),
  literalString:
    (...values) =>
    ($) =>
      $.literalString(...values),
  literalNumber:
    (...values) =>
    ($) =>
      $.literalNumber(...values),
  tagsum: (members) => ($) => $.tagsum(struct$.eta(members, (p) => p($))),
  datetime: ($) => $.datetime,
  age: ($) => $.age,
  birthday: ($) => $.birthday,
  optional: (item) => ($) => $.optional(item($)),
  unit: ($) => $.unit,
};

export const Zero: Algebra1$<zero$.Zero$K1> = {
  null: { zero: null },
  nullable: (item) => ({ zero: null }),
  true: { zero: true },
  false: { zero: false },
  boolean: { zero: false },
  zero: { zero: 0 },
  one: { zero: 1 },
  real: { zero: 0 as number$.Real },
  integer: { zero: 0 as number$.Integer },
  positive: { zero: 1 as number$.Positive },
  negative: { zero: -1 as number$.Negative },
  nonNegative: { zero: 0 },
  natural: { zero: 0 as number$.Natural },
  even: { zero: 0 as number$.Even },
  odd: { zero: 1 as number$.Odd },
  number: { zero: 0 },
  uuid: { zero: uuid.NIL as string$.UUID },
  timestampISO8601: { zero: string$.timestampISO8601(DateTime.now()) },
  string: { zero: "" },
  array: (item) => ({ zero: [] }),
  struct: (props) => ({ zero: struct$.eta(props, (fa) => fa.zero) }),
  literalBoolean: (...values) => ({ zero: values[0] }),
  literalString: (...values) => ({ zero: values[0] }),
  literalNumber: (...values) => ({ zero: values[0] }),
  tagsum: (members) => {
    for (const p in members) {
      return {
        zero: {
          [TagKey]: p,
          value: members[p].zero,
        },
      };
    }
    throw Error("No memebers defined for tagsum");
  },
  datetime: { zero: DateTime.now() },
  age: { zero: 0 as number$.Natural },
  birthday: { zero: DateTime.now() },
  optional: (item) => ({ zero: option.none() }),
  unit: { zero: unit },
};

export const makeTagSumBuild = tagsum$.Build<ProgramK1>().tagsum;

export const makeTagSumUnbuild =
  <S extends Record<string, unknown>>(_: struct$.Struct1$<ProgramK1, S>) =>
  <R>(e: tagsum$.TagSum<S>, pattern: struct$.Struct1$<FnTargetK1<R>, S>) =>
    tagsum$.Unbuild<R>().tagsum<S>(pattern)(e);

export interface StringEnumSchema<
  A extends readonly [string, ...(readonly string[])]
> {
  readonly values: A;
  readonly literalString: Program<A[number]>;
  readonly tagsum: Program<tagsum$.TagSum<{ [K in A[number]]: Unit }>>;
  readonly toValue: (
    x: tagsum$.TagSum<{ [K in A[number]]: Unit }>
  ) => A[number];
  readonly fromValue: (
    x: A[number]
  ) => tagsum$.TagSum<{ [K in A[number]]: Unit }>;
}

export function makeLiteralValues<A extends readonly [number, ...number[]]>(
  ...values: A
) {
  return {
    values,
    literalNumber: $.literalNumber(...values),
  };
}

export const makeEnum = <A extends readonly [string, ...ReadonlyArray<string>]>(
  ...values: A
): StringEnumSchema<A> => {
  const o: Partial<{ [K in A[number]]: Program<Unit> }> = {};
  for (let v of values) {
    o[v as A[number]] = $.unit;
  }
  return {
    values,
    literalString: $.literalString(...values),
    tagsum: $.tagsum(o as { [K in A[number]]: Program<Unit> }),
    toValue: (x) => x[TagKey],
    fromValue: (x) => ({ [TagKey]: x, value: unit }),
  };
};

export function structPropLens<S extends Record<string, unknown>>(
  s: struct$.Struct1$<ProgramK1, S>
): struct$.Struct1$<lens.LensCK1<S>, S> {
  return struct$.etaWithKey(
    s,
    <K extends keyof S>(k: K) =>
      () =>
        lens.prop<S>()(k)
  );
}

export function structPropAffine<S extends Record<string, unknown>>(
  s: struct$.Struct1$<ProgramK1, S>
): struct$.Struct1$<affine.AffineCK1<option.Option<S>>, S> {
  return struct$.etaWithKey(
    s,
    <K extends keyof S>(k: K) =>
      () =>
        affine.build<option.Option<S>, option.Option<S>, S[K], S[K]>(
          (s) =>
            option.unbuild(s, {
              Some(s_) {
                return either.right(s_[k]);
              },
              None(_) {
                return either.left(s);
              },
            }),
          (s_, b) => pipe(s_).then(option.map((sv) => ({ ...sv, [k]: b }))).done
        )
  );
}
