import { DateTime } from "luxon";
import * as P from "./Pluck";
import * as VA from "./Value";
import * as GQL from "graphql/language";
import { ObjectValueNodeFactoryK2, ObjectValueNodeK1 } from "./share";
import { HKT1, Kind1 } from "@chongming/fp";

export type CompareOp = "lt" | "lte" | "gt" | "gte";

type Compareable<TVariable, TSource, T, R> = (
  p: P.Program<TSource, T>,
  op: CompareOp,
  value: VA.Program<TVariable, T>
) => R;

export interface Algebra1$<F extends HKT1, TVariable, TSource> {
  isNull: <A>(
    p: P.Program<TSource, A | null>,
    isNull: boolean
  ) => Kind1<F, boolean>;
  found: <A>(p: P.Program<TSource, A | null>) => Kind1<F, boolean>;
  in: <A>(
    p: P.Program<TSource, A>,
    values: VA.Program<TVariable, A[]>
  ) => Kind1<F, boolean>;
  eq: <A>(
    p: P.Program<TSource, A>,
    value: VA.Program<TVariable, A>
  ) => Kind1<F, boolean>;
  compare: Compareable<TVariable, TSource, number, Kind1<F, boolean>> &
    Compareable<TVariable, TSource, DateTime, Kind1<F, boolean>> &
    Compareable<TVariable, TSource, string, Kind1<F, boolean>>;
}
export type Program<TVariable, TSource> = <F extends HKT1>(
  $: Algebra1$<F, TVariable, TSource>
) => Kind1<F, boolean>;

export const make = <TVariable, TSource>(
  S: Program<TVariable, TSource>
): Program<TVariable, TSource> => S;

export const ObjectValueNode = <E, V>(
  V$: VA.Algebra1$<ObjectValueNodeK1, V>,
  P$: P.Algebra2$<ObjectValueNodeFactoryK2>
): Algebra1$<ObjectValueNodeK1, E, V> => ({
  isNull: (p, v) => {
    return p(P$)({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: "_is_null",
          },
          value: {
            kind: GQL.Kind.BOOLEAN,
            value: v,
          },
        },
      ],
    });
  },
  found(p) {
    return p(P$)({
      kind: GQL.Kind.OBJECT,
      fields: [],
    });
  },
  in: (p, v) => {
    return p(P$)({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: "_in",
          },
          value: v(V$),
        },
      ],
    });
  },
  eq: (p, v) => {
    return p(P$)({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: "_eq",
          },
          value: v(V$),
        },
      ],
    });
  },
  compare: (p, op, v) => {
    return p(P$)({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: `_${op}`,
          },
          value: v(V$),
        },
      ],
    });
  },
});
