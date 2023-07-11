import * as W from "./Where";
import * as C from "./Column";
import * as V from "./Value";
import * as O from "./OrderBy";
import * as P from "./Pluck";
import * as PA from "./Pagination";
import * as GQL from "graphql/language";
import { ObjectValueNodeK1 } from "./share";
import { flip, Kind1, option, pipe, uncurry2 } from "@chongming/fp";
import { array as A } from "@chongming/builtins";

export interface Algebra$<TVariable, TSource, T> {
  where: (WS: W.Program<TVariable, TSource>) => T;
  orderBy: (OS: O.Program<TSource>) => T;
  pagination: (PS: PA.Syntax<TVariable>) => T;
  combine: (second: T) => (first: T) => T;
  empty: T;
}

export type Program<TVariable, TSource> = <T>(
  $: Algebra$<TVariable, TSource, T>
) => T;

export const getSemantic = <E, V>(): Algebra$<
  E,
  V,
  readonly GQL.ArgumentNode[]
> => {
  const W$: W.Algebra1$<ObjectValueNodeK1, E, V> = W.getValueNodeSemantic(
    C.ObjectValueNode(V.ObjectValueNode(), P.ObjectValueNode)
  );
  const O$ = O.QueryValueNodes(P.ObjectValueNode);
  const PA$: PA.Semantic<V, readonly GQL.ArgumentNode[]> = PA.getSemantic(
    V.ObjectValueNode()
  );
  return {
    where: (P) =>
      A.of({
        kind: GQL.Kind.ARGUMENT,
        name: {
          kind: GQL.Kind.NAME,
          value: "where",
        },
        value: P(W$),
      }),
    orderBy: (P) =>
      A.of({
        kind: GQL.Kind.ARGUMENT,
        name: {
          kind: GQL.Kind.NAME,
          value: "order_by",
        },
        value: {
          kind: GQL.Kind.LIST,
          values: P(O$),
        },
      }),
    pagination: (P) => PA.interpret(PA$)(P),
    combine: A.concat,
    empty: A.empty(),
  };
};

export const make = <TVariable, TSource>({
  where,
  orderBy,
  pagination,
}: {
  where?: W.Program<TVariable, TSource>;
  orderBy?: O.Program<TSource>;
  pagination?: PA.Syntax<TVariable>;
}): Program<TVariable, TSource> => {
  return ($) => {
    const w = option.Functor.map($.where, option.fromNullable(where));
    const o = option.Functor.map($.orderBy, option.fromNullable(orderBy));
    const p = option.Functor.map($.pagination, option.fromNullable(pagination));
    return A.Foldable.foldl(
      uncurry2(flip($.combine)),
      $.empty,
      A.compact([w, o, p])
    );
  };
};
