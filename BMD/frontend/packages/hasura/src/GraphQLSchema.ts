import { HKT1, HKT2, Kind1, Kind2 } from "@chongming/fp";
import { schema$, string$ } from "@chongming/schemable";
import * as GQL from "graphql/language";
import {
  GraphQLFieldNodeFactory,
  GraphQLFieldNodeFactoryK2,
  nameNode,
} from "./share";

export interface AggregateSchema<A> {
  aggregate: {
    count: number;
  };
  nodes: A[];
}

export interface Algebra2$<S extends HKT2> {
  boolean: Kind2<S, false, boolean>;
  number: Kind2<S, false, number>;
  string: Kind2<S, false, string>;
  uuid: Kind2<S, false, string$.UUID>;
  datetime: Kind2<S, false, string$.TimeStampISO8601>;
  readonly nullable: <A, E>(
    item: Kind2<S, E, NonNullable<A>>
  ) => Kind2<S, E, A | null>;
  readonly struct: <A extends Record<string, unknown>>(
    properties: {
      [K in keyof A]: Kind2<S, boolean, A[K]>;
    }
  ) => Kind2<S, false, { [K in keyof A]: A[K] }>;
  readonly array: <A>(item: Kind2<S, false, A>) => Kind2<S, true, Array<A>>;
  readonly aggregate: <A>(
    item: Kind2<S, false, A>
  ) => Kind2<S, true, AggregateSchema<A>>;
}

export type Program<B, T> = <S extends HKT2>($: Algebra2$<S>) => Kind2<S, B, T>;

export type SchemaOf<A> = A extends Program<infer _, infer T> ? T : never;

export const make = <B, T>(S: Program<B, T>): Program<B, T> => S;

const leafField = (name: string): GQL.FieldNode => ({
  kind: GQL.Kind.FIELD,
  name: nameNode(name),
});

export const QuerySetNodeSemantic: Algebra2$<GraphQLFieldNodeFactoryK2> = {
  boolean: leafField,
  number: leafField,
  string: leafField,
  uuid: leafField,
  datetime: leafField,
  nullable: (item) => item,
  struct: (properties) => {
    const selections: GQL.FieldNode[] = [];
    for (const pname in properties) {
      selections.push(properties[pname](pname));
    }
    return (name: string) => ({
      kind: GQL.Kind.FIELD,
      name: nameNode(name),
      selectionSet: {
        kind: GQL.Kind.SELECTION_SET,
        selections,
      },
    });
  },
  array: (item) => item,
  aggregate: <S, T>(item: Kind2<GraphQLFieldNodeFactoryK2, false, T>) => {
    const r: Kind2<GraphQLFieldNodeFactoryK2, true, T> = (fieldName) => {
      const base = item("nodes");
      const result: GQL.FieldNode = {
        kind: GQL.Kind.FIELD,
        name: nameNode(fieldName),
        selectionSet: {
          kind: GQL.Kind.SELECTION_SET,
          selections: [
            {
              kind: GQL.Kind.FIELD,
              name: nameNode("aggregate"),
              selectionSet: {
                kind: GQL.Kind.SELECTION_SET,
                selections: [leafField("count")],
              },
            },
            base,
          ],
        },
      };
      return result;
    };
    return r;
  },
};

export const compile = <B, T>(S: Program<B, T>): GraphQLFieldNodeFactory =>
  S(QuerySetNodeSemantic);

interface GraphQLSchemaToCommonSyntaxK2 extends HKT2 {
  readonly R: schema$.Program<this[1]>;
}

export const CommonSyntaxSemantic: Algebra2$<GraphQLSchemaToCommonSyntaxK2> = {
  boolean: ($) => $.boolean,
  number: ($) => $.number,
  string: ($) => $.string,
  uuid: ($) => $.uuid,
  datetime: ($) => $.timestampISO8601,
  nullable: (item) => ($) => $.nullable(item($)),
  struct:
    <A extends Record<string, unknown>>(
      properties: {
        [K in keyof A]: Kind1<schema$.ProgramK1, A[K]>;
      }
    ): Kind1<schema$.ProgramK1, { [K in keyof A]: A[K] }> =>
    ($) => {
      const result: { [K in keyof A]?: schema$.Program<A[K]> } = {};
      for (const pname in properties) {
        result[pname] = properties[pname]($) as any; // TODO: fix this;
      }
      return $.struct(result as any); // TODO: fix this
    },
  array: (item) => ($) => $.array(item($)),
  aggregate: (item) => ($) =>
    $.struct({
      aggregate: $.struct({
        count: $.number,
      }),
      nodes: $.array(item($)),
    }),
};
export const toCommonSyntax = <B, T>(S: Program<B, T>): schema$.Program<T> =>
  S(CommonSyntaxSemantic);
