import * as C from "./Column";
import * as GQL from "graphql/language";
import { ObjectValueNodeK1 } from "./share";
import {
  boolean$,
  constant$,
  heyting$,
  HKT1,
  Kind1,
  Partial2K1,
} from "@chongming/fp";
import { schema$ } from "@chongming/schemable";

export interface Algebra1$<S extends HKT1, TVariable, TSource>
  extends boolean$.Boolean$<Kind1<S, boolean>> {
  col: (syntax: C.Program<TVariable, TSource>) => Kind1<S, boolean>;
}

export type Program<TVariable, TSource> = <F extends HKT1>(
  $: Algebra1$<F, TVariable, TSource>
) => Kind1<F, boolean>;

export function make<E, V>(syntax: Program<E, V>): Program<E, V> {
  return syntax;
}

export const getValueNodeSemantic = <E, V>(
  C$: C.Algebra1$<ObjectValueNodeK1, E, V>
): Algebra1$<Partial2K1<constant$.ConstantK2, GQL.ValueNode>, E, V> => {
  const not = (node: GQL.ValueNode): GQL.ObjectValueNode => ({
    kind: GQL.Kind.OBJECT,
    fields: [
      {
        kind: GQL.Kind.OBJECT_FIELD,
        name: {
          kind: GQL.Kind.NAME,
          value: "_not",
        },
        value: node,
      },
    ],
  });

  const trueNode: GQL.ObjectValueNode = {
    kind: GQL.Kind.OBJECT,
    fields: [],
  };

  const r: Algebra1$<Partial2K1<constant$.ConstantK2, GQL.ValueNode>, E, V> = {
    true: trueNode,
    false: not(trueNode),
    not,
    and: (fst, snd) => ({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: "_and",
          },
          value: {
            kind: GQL.Kind.LIST,
            values: [fst, snd],
          },
        },
      ],
    }),
    conj: (fst, snd) => r.and(fst, snd),
    implies: (a, b) => r.or(r.not(a), r.and(a, b)),
    or: (fst, snd) => ({
      kind: GQL.Kind.OBJECT,
      fields: [
        {
          kind: GQL.Kind.OBJECT_FIELD,
          name: {
            kind: GQL.Kind.NAME,
            value: "_or",
          },
          value: {
            kind: GQL.Kind.LIST,
            values: [fst, snd],
          },
        },
      ],
    }),
    dist: (fst, snd) => r.or(fst, snd),
    col: (s) => s(C$),
  };
  return r;
};
