import {
  AsK1,
  eq$,
  FnTargetK1,
  HKT1,
  HKT2,
  identity$,
  Kind1,
  Kind2,
  option,
  TagKey,
  Unit,
} from "@chongming/fp";
import { getOption, prism } from "@chongming/optics";
import { fake$, struct$ } from ".";

export type TagValue<K, A> = { readonly [TagKey]: K; readonly value: A };

export interface WithTagK2 extends HKT2 {
  readonly R: TagValue<this[0], this[1]>;
}

export type FieldUnion<C> = C[keyof C];

// 非泛型tagsum
export type TagSum<M> = FieldUnion<struct$.StructWithKey2$<WithTagK2, M>>;

export type Tags<T> = T extends TagSum<infer M> ? keyof M : never;

export interface TagSum1K1<M extends HKT1> extends HKT1 {
  readonly R: FieldUnion<struct$.StructWithKey2$<WithTagK2, Kind1<M, this[0]>>>;
}

export interface InvokeByTagSum1K1<F extends HKT1> extends HKT1 {
  readonly R: Kind1<F, TagSum<this[0]>>;
}

export interface TagSum2K2<Model extends HKT2> extends HKT2 {
  readonly R: FieldUnion<
    struct$.StructWithKey2$<WithTagK2, Kind2<Model, this[0], this[1]>>
  >;
}

export interface Builder1$<M extends HKT1> {
  readonly build: <A>() => Kind1<
    struct$.Struct11$K1<FnTargetK1<Kind1<TagSum1K1<M>, A>>, M>,
    A
  >;
}

export interface UnBuilder1<M extends HKT1> {
  <A, R>(
    value: Kind1<TagSum1K1<M>, A>,
    pattern: Kind1<struct$.Struct11$K1<FnTargetK1<R>, M>, A>
  ): R;
}

export interface Matcher1$<M extends HKT1> {
  readonly match: <A, R>(
    pattern: Kind1<struct$.Struct11$K1<FnTargetK1<R>, M>, A>,
    value: Kind1<TagSum1K1<M>, A>
  ) => R;
}

export interface Builder2<Model extends HKT2, A, B> {
  readonly build: Kind2<
    struct$.Struct12$K2<FnTargetK1<Kind2<TagSum2K2<Model>, A, B>>, Model>,
    A,
    B
  >;
}

export interface UnBuilder2<Model extends HKT2> {
  <A, B, R>(
    value: Kind2<TagSum2K2<Model>, A, B>,
    pattern: Kind2<struct$.Struct12$K2<FnTargetK1<R>, Model>, A, B>
  ): R;
}

export interface Matcher2<Model extends HKT2> {
  readonly match: <A, B, R>(
    pattern: Kind2<struct$.Struct12$K2<FnTargetK1<R>, Model>, A, B>,
    value: Kind2<TagSum2K2<Model>, A, B>
  ) => R;
}

export interface Algebra11$<F extends HKT1, G extends HKT1> {
  readonly tagsum: <A extends Record<string, unknown>>(
    memebers: struct$.Struct1$<F, A>
  ) => Kind1<G, A>;
}

export interface Builder1 extends HKT1 {
  readonly R: struct$.Struct1$<FnTargetK1<TagSum<this[0]>>, this[0]>;
}

export const Build = <F extends HKT1>(): Algebra11$<F, Builder1> => {
  return {
    tagsum: <U>(members: struct$.Struct1$<F, U>) => {
      const o: Partial<struct$.Struct1$<FnTargetK1<TagSum<U>>, U>> = {};
      for (let k in members) {
        o[k] = (value: U[typeof k]) => ({
          [TagKey]: k,
          value,
        });
      }
      return o as struct$.Struct1$<FnTargetK1<TagSum<U>>, U>;
    },
  };
};

export const Unbuild = <R>(): Algebra11$<
  FnTargetK1<R>,
  InvokeByTagSum1K1<FnTargetK1<R>>
> => ({
  tagsum: (p) => (e) => p[e[TagKey]](e.value),
});

export const Eq: Algebra11$<eq$.Eq$K1, InvokeByTagSum1K1<eq$.Eq$K1>> = {
  tagsum: (members) => ({
    equals(x, y) {
      if (x[TagKey] !== y[TagKey]) {
        return false;
      }
      return members[x[TagKey]].equals(x.value, y.value);
    },
  }),
};

export const PrismFromUnknown: Algebra11$<
  prism.FromUnknownK1,
  InvokeByTagSum1K1<prism.FromUnknownK1>
> = {
  tagsum: <A extends Record<string, unknown>>(
    members: struct$.Struct1$<prism.FromUnknownK1, A>
  ) =>
    prism.buildC<unknown, TagSum<A>>(
      (x) => {
        // TODO: remove useage of isSome, use foldMap of option alt instead
        for (const pname in members) {
          const v = option.Functor.map(
            (v) => ({ value: v, [TagKey]: pname }),
            getOption(members[pname])(x)
          );
          if (option.isSome(v)) {
            return v;
          }
        }
        return option.none();
      },
      (b) => b.value
    ),
};

export const Fake: Algebra11$<
  fake$.Fake$K1,
  InvokeByTagSum1K1<fake$.Fake$K1>
> = {
  tagsum: <A>(members: struct$.Struct1$<fake$.Fake$K1, A>) => ({
    sample: (spec) => {
      const ps: (keyof A)[] = Object.keys(members) as (keyof A)[];
      const p = fake$.choose(ps).sample(spec);
      const v: TagSum<A> = {
        value: members[p].sample(spec),
        [TagKey]: p,
      };
      return v;
    },
  }),
};

export type TagSumUOfSchema<T> = T extends struct$.Struct1$<infer _, infer U>
  ? U
  : never;
