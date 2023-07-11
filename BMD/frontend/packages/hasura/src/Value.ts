import { HKT1, Kind1 } from "@chongming/fp";
import * as GQL from "graphql/language";
import { ObjectValueNodeK1 } from "./share";

export interface Algebra1$<S extends HKT1, V> {
  string: (x: string) => Kind1<S, string>;
  integer: (x: number) => Kind1<S, number>;
  float: (x: number) => Kind1<S, number>;
  boolean: (x: boolean) => Kind1<S, boolean>;
  var: <K extends keyof V>(key: K & string) => Kind1<S, V[K]>;
}

export type Program<V, T> = <S extends HKT1>($: Algebra1$<S, V>) => Kind1<S, T>;

export function make<V, T>(syntax: Program<V, T>): Program<V, T> {
  return syntax;
}

export const ObjectValueNode = <V>(): Algebra1$<ObjectValueNodeK1, V> => ({
  string: (value) => ({
    kind: GQL.Kind.STRING,
    value,
  }),
  integer: (value) => ({
    kind: GQL.Kind.INT,
    value: value.toString(),
  }),
  float: (value) => ({
    kind: GQL.Kind.FLOAT,
    value: value.toString(),
  }),
  boolean: (value) => ({
    kind: GQL.Kind.BOOLEAN,
    value,
  }),
  var: (name) => ({
    kind: GQL.Kind.VARIABLE,
    name: {
      kind: GQL.Kind.NAME,
      value: name,
    },
  }),
});
