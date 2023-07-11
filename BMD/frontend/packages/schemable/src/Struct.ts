import { record } from "@chongming/builtins";
import {
  applicative$,
  constant$,
  eq$,
  HKT1,
  HKT2,
  identity$,
  Kind1,
  Kind2,
  NaturalTransformation11,
  option,
  Partial2K1,
  Product11K1,
} from "@chongming/fp";
import { prism, fold, coGetter } from "@chongming/optics";
import { fake$ } from ".";

// 对struct结构的 函子 的 'map'，即把某个函子应用到S的每个字段上，保持S的结构。
// forall S. Struct1<Identity.Identity1, S> = S

export type Struct1$<F extends HKT1, S> = {
  readonly [K in keyof S]: Kind1<F, S[K]>;
};

export type Struct1$F<T> = T extends Struct1$<infer F, unknown> ? F : never;

export type StructWithKey2$<F extends HKT2, S> = {
  readonly [K in keyof S]: Kind2<F, K, S[K]>;
};

// 对arity 为 1 的泛型 struct结构的 函子 的 'map'，即把某个函子应用到S的每个字段上，保持S的结构。
// forall S. Kind1<Struct11K1<Identity.Identity1, S>, A> = Kind1<S, A>
export interface Struct11$K1<F extends HKT1, S extends HKT1> extends HKT1 {
  readonly R: Struct1$<F, Kind1<S, this[0]>>;
}

export interface StructWithKey21$K1<F extends HKT2, S extends HKT1>
  extends HKT1 {
  readonly R: StructWithKey2$<F, Kind1<S, this[0]>>;
}

// 对arity 为 2 的泛型 struct结构的 函子 的 'map'，即把某个函子应用到S的每个字段上，保持S的结构。
// forall S. Kind2<Struct11K1<Identity.Identity1, S>, A, B> = Kind2<S, A, B>
export interface Struct12$K2<F extends HKT1, S extends HKT2> extends HKT2 {
  readonly R: Struct1$<F, Kind2<S, this[0], this[1]>>;
}

export interface StructWithKey22$K2<F extends HKT2, S extends HKT2>
  extends HKT2 {
  readonly R: StructWithKey2$<F, Kind2<S, this[0], this[1]>>;
}

export const eta = <F extends HKT1, G extends HKT1, S>(
  s: Struct1$<F, S>,
  t: NaturalTransformation11<F, G>
): Struct1$<G, S> => {
  const result: Partial<Struct1$<G, S>> = {};
  for (let p in s) {
    result[p] = t(s[p]);
  }
  return result as Struct1$<G, S>;
};

export const etaWithKey = <
  F extends HKT1,
  G extends HKT1,
  K extends string | number | symbol,
  S extends Record<K, unknown>
>(
  s: Struct1$<F, S>,
  f: <K extends keyof S>(k: K) => (fa: Kind1<F, S[K]>) => Kind1<G, S[K]>
): Struct1$<G, S> => {
  const result: Partial<Struct1$<G, S>> = {};
  for (let p in s) {
    result[p] = f(p)(s[p]);
  }
  return result as Struct1$<G, S>;
};

export const product = <F extends HKT1, G extends HKT1, S>(
  F$: Struct1$<F, S>,
  G$: Struct1$<G, S>
): Struct1$<Product11K1<F, G>, S> => {
  const result: Partial<Struct1$<Product11K1<F, G>, S>> = {};
  for (let p in F$) {
    result[p] = [F$[p], G$[p]];
  }
  return result as Struct1$<Product11K1<F, G>, S>;
};

export const toRecord = <
  F extends HKT1,
  S extends Record<string | number | symbol, unknown>
>(
  $: Struct1$<F, S>
): Record<keyof S, Kind1<F, S[keyof S]>> => $;

export const fromRecord = <
  F extends HKT1,
  S extends Record<string | number | symbol, Kind1<F, unknown>>
>(
  $: S
): Struct1$<F, S> => $;

// { k: F a } -> G { k: a }
export interface Algebra11$<F extends HKT1, G extends HKT1> {
  readonly struct: <S>(
    properties: Struct1$<F, S>
  ) => Kind1<G, Struct1$<identity$.IdentityK1, S>>;
}

interface EqStructSourceK1 extends HKT1 {
  readonly R: [[this[0], this[0]], eq$.Eq$<this[0]>];
}

export const Apply = <F extends HKT1>(
  $: applicative$.Applicative1$<F>
): Algebra11$<F, F> => ({
  struct: <S>(props: Struct1$<F, S>) => {
    let result: Kind1<F, Partial<Struct1$<identity$.IdentityK1, S>>> = $.of({});
    for (const p in props) {
      result = $.lift2(
        (v, pv) => ({
          ...v,
          [p]: pv,
        }),
        result,
        props[p]
      );
    }
    return result as Kind1<F, Struct1$<identity$.IdentityK1, S>>;
  },
});

export const Eq: Algebra11$<eq$.Eq$K1, eq$.Eq$K1> = {
  struct: <S>(
    props: Struct1$<eq$.Eq$K1, S>
  ): eq$.Eq$<Struct1$<identity$.IdentityK1, S>> => ({
    equals: (x, y) => {
      const ipt = product(product(x, y), props);
      const rb: Record<keyof S, boolean> = toRecord(
        eta<EqStructSourceK1, Partial2K1<constant$.ConstantK2, boolean>, S>(
          ipt,
          ([[ax, ay], eqA]) => eqA.equals(ax, ay)
        )
      );
      for (const p in rb) {
        if (!rb[p]) {
          return false;
        }
      }
      return true;
    },
  }),
};
export const PrismFromUnknown: Algebra11$<
  Partial2K1<prism.PrismCK2, unknown>,
  Partial2K1<prism.PrismCK2, unknown>
> = {
  struct: <A>(propPrisms: Struct1$<Partial2K1<prism.PrismCK2, unknown>, A>) =>
    prism.pipe$(prism.record).then(
      prism.buildC<
        Record<string | number | symbol, unknown>,
        { [K in keyof A]: A[K] }
      >(
        (x) => {
          for (const pname in propPrisms) {
            if (!record.has(pname, x)) {
              return option.none();
            }
          }
          const parsed = etaWithKey<
            Partial2K1<prism.PrismCK2, unknown>,
            option.OptionK1,
            keyof A,
            A
          >(propPrisms, (k) => (p) => fold.getOption(p)(x[k]));
          return Apply(option.Applicative).struct(parsed);
        },
        (props) =>
          eta(
            product<
              Partial2K1<prism.PrismCK2, unknown>,
              identity$.IdentityK1,
              A
            >(propPrisms, props),
            ([p, v]) => coGetter.coGet(p)(v)
          )
      )
    ).done,
};

export const Fake: Algebra11$<fake$.Fake$K1, fake$.Fake$K1> = {
  struct: <S>(props: Struct1$<fake$.Fake$K1, S>) => ({
    sample: (c) => eta(props, (p) => p.sample(c)),
  }),
};
