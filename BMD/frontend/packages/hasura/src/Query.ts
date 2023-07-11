import * as A from "./Argument";
import {
  nameNode,
  GraphQLFieldNodeFactory,
  GraphQLFieldNodeFactoryK2,
} from "./share";
import * as GQL from "graphql/language";
import * as GQLSchema from "./GraphQLSchema";
import * as V from "./Variable";
import { AsK3, HKT3, Kind2, Kind3 } from "@chongming/fp";
import { string$, struct$ } from "@chongming/schemable";

type Model<F extends HKT3, B, S, T> = Kind3<F, B, S, T>;
type ModelValue<F extends HKT3, T> = Model<F, false, T, T>;

export interface AggregateSchema<A> {
  aggregate: {
    count: number;
  };
  nodes: A[];
}

export interface Algebra3$<F extends HKT3, TVariable> {
  readonly boolean: ModelValue<F, boolean>;
  readonly number: ModelValue<F, number>;
  readonly string: ModelValue<F, string>;
  readonly uuid: ModelValue<F, string$.UUID>;
  readonly datetime: ModelValue<F, string$.TimeStampISO8601>;
  readonly nullable: <A, S>(
    item: Model<F, false, NonNullable<S>, NonNullable<A>>
  ) => Model<F, false, S | null, A | null>;
  // readonly value: <T>() => Model1Value<F, false, T>;
  readonly struct: <A extends Record<string, unknown>, S extends A>(
    properties: {
      [K in keyof A]: Model<F, boolean, S[K], A[K]>;
    }
  ) => Model<F, false, { [K in keyof S]: S[K] }, { [K in keyof A]: A[K] }>;
  readonly array: <TSource, A>(
    argument: A.Program<TVariable, TSource>,
    item: Model<F, false, TSource, A>
  ) => Model<F, true, readonly TSource[], readonly A[]>;
  readonly aggregate: <TSource, A>(
    argument: A.Program<TVariable, TSource>,
    item: Model<F, false, TSource, A>
  ) => Model<F, true, AggregateSchema<TSource>, AggregateSchema<A>>;
}

export type Program<V, B, S, T> = <F extends HKT3>(
  $: Algebra3$<F, V>
) => Model<F, B, S, T>;

export const make = <V, B, S, T>(S: Program<V, B, S, T>): Program<V, B, S, T> =>
  S;

export interface ProgramK3<V> extends HKT3 {
  readonly R: Program<V, this[0], this[1], this[2]>;
}

export const QueryFieldNodeFactoryAlgebra = <TVariable>(): Algebra3$<
  AsK3<GraphQLFieldNodeFactory>,
  TVariable
> => ({
  boolean: leafField,
  number: leafField,
  string: leafField,
  uuid: leafField,
  datetime: leafField,
  nullable: (item) => item,
  // value: () => (S) => GQLSchema.compile(S),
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
  array: (args, item) => (fieldName) => {
    const base = item(fieldName);
    const result: GQL.FieldNode = {
      ...base,
      arguments: args(A.getSemantic()),
    };
    return result;
  },
  aggregate: <TSource, T>(
    args: A.Program<TVariable, TSource>,
    item: Kind2<GraphQLFieldNodeFactoryK2, false, T>
  ) => {
    const r: Kind2<GraphQLFieldNodeFactoryK2, true, T> = (fieldName) => {
      const result: GQL.FieldNode = {
        kind: GQL.Kind.FIELD,
        name: nameNode(fieldName),
        arguments: args(A.getSemantic<TVariable, TSource>()),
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
            ...(() => {
              const base = item("nodes");
              if (
                base.selectionSet &&
                base.selectionSet.selections.length > 0
              ) {
                return [base];
              } else {
                return [];
              }
            })(),
          ],
        },
      };
      return result;
    };
    return r;
  },
});

interface QueryToGraphQLSchemaK3 extends HKT3 {
  readonly R: GQLSchema.Program<this[0], this[2]>;
}

const getQueryToGraphQLSyntaxSemantic = <V>(): Algebra3$<
  QueryToGraphQLSchemaK3,
  V
> => ({
  boolean: ($) => $.boolean,
  number: ($) => $.number,
  string: ($) => $.string,
  uuid: ($) => $.uuid,
  datetime: ($) => $.datetime,
  nullable: (item) => ($) => $.nullable(item($)),
  struct: (properties) => ($) => {
    const result: any = {};
    for (const pname in properties) {
      result[pname] = properties[pname]($);
    }
    return $.struct(result);
  },
  array: (_, item) => ($) => $.array(item($)),
  aggregate: (_, item) => ($) => $.aggregate(item($)),
});

export const toGraphQLSchema = <V, B, S, T>(
  S: Program<V, B, S, T>
): GQLSchema.Program<B, T> => S(getQueryToGraphQLSyntaxSemantic<V>());

export type ResponseType<A> = A extends Program<any, any, any, infer T>
  ? T
  : never;

export const $ = <V>(): Algebra3$<ProgramK3<V>, V> => ({
  boolean: ($) => $.boolean,
  number: ($) => $.number,
  string: ($) => $.string,
  uuid: ($) => $.uuid,
  datetime: ($) => $.datetime,
  nullable: (item) => ($) => $.nullable(item($)),
  struct:
    <A extends Record<string, unknown>, S extends A>(
      props: {
        [K in keyof A]: Model<ProgramK3<V>, boolean, S[K], A[K]>;
      }
    ) =>
    <F extends HKT3>($: Algebra3$<F, V>) =>
      $.struct(struct$.eta(props, (p) => (p as any)($))), // TODO: fix any here
  array: (args, item) => ($) => $.array(args, item($)),
  aggregate: (args, item) => ($) => $.aggregate(args, item($)),
});

const leafField = (name: string): GQL.FieldNode => ({
  kind: GQL.Kind.FIELD,
  name: nameNode(name),
});

export const withVariable = <V extends Record<string, unknown>>(
  vs: V.VariableDefinition<V>
) => $<V.VariableType<typeof vs>>();

export const makeStaticQuery = $<{}>();
