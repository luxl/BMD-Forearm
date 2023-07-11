import * as VA from "./Value";
import * as GQL from "graphql/language";
import { ObjectValueNodeK1 } from "./share";

export interface Semantic<V, T> {
  limit: (value: VA.Program<V, number>) => T;
  limitAndOffset: (e: {
    limit: VA.Program<V, number>;
    offset: VA.Program<V, number>;
  }) => T;
}

export type Syntax<V> = <T>($: Semantic<V, T>) => T;

export const make = <V>(S: Syntax<V>): Syntax<V> => S;
export const interpret =
  <V, T>($: Semantic<V, T>) =>
  (S: Syntax<V>): T =>
    S($);

const limitOffsetNode = <V>(
  name: string,
  V$: VA.Algebra1$<ObjectValueNodeK1, V>,
  value: VA.Program<V, number>
): GQL.ArgumentNode => ({
  kind: GQL.Kind.ARGUMENT,
  name: {
    kind: GQL.Kind.NAME,
    value: name,
  },
  value: value(V$),
});

export const getSemantic = <V>(
  V$: VA.Algebra1$<ObjectValueNodeK1, V>
): Semantic<V, GQL.ArgumentNode[]> => ({
  limit: (value) => [limitOffsetNode("limit", V$, value)],
  limitAndOffset: ({ limit, offset }) => [
    limitOffsetNode("limit", V$, limit),
    limitOffsetNode("offset", V$, offset),
  ],
});
