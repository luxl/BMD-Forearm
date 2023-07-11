import * as GQL from "graphql/language";
import { HKT1, Kind1, Partial2K1, constant$ } from "@chongming/fp";
import { number$, string$ } from "@chongming/schemable";

export interface Algebra1$<S extends HKT1> {
  readonly boolean: Kind1<S, boolean>;
  readonly integer: Kind1<S, number$.Integer>;
  readonly float: Kind1<S, number>;
  readonly string: Kind1<S, string>;
  readonly uuid: Kind1<S, string$.UUID>;
  readonly datetime: Kind1<S, string$.TimeStampISO8601>;
  readonly array: <A>(item: Kind1<S, A>) => Kind1<S, A[]>;
}

export type Program<T> = <F extends HKT1>($: Algebra1$<F>) => Kind1<F, T>;

export interface ProgramK1 extends HKT1 {
  readonly R: Program<this[0]>;
}

export const make = <T>(S: Program<T>): Program<T> => S;

export const $: Algebra1$<ProgramK1> = {
  boolean: ($) => $.boolean,
  integer: ($) => $.integer,
  float: ($) => $.float,
  string: ($) => $.string,
  uuid: ($) => $.uuid,
  datetime: ($) => $.datetime,
  array: (item) => ($) => $.array(item($)),
};

const namedTypeNode = (typeName: string): GQL.NamedTypeNode => ({
  kind: GQL.Kind.NAMED_TYPE,
  name: {
    kind: GQL.Kind.NAME,
    value: typeName,
  },
});

export const VariableTypeSemantic: Algebra1$<
  Partial2K1<constant$.ConstantK2, GQL.TypeNode>
> = {
  boolean: namedTypeNode("Boolean"),
  integer: namedTypeNode("Int"),
  float: namedTypeNode("Float"),
  string: namedTypeNode("String"),
  uuid: namedTypeNode("uuid"),
  datetime: namedTypeNode("timestamptz"),
  array: (item) => {
    const result: GQL.TypeNode = {
      kind: GQL.Kind.LIST_TYPE,
      type: item,
    };
    return result;
  },
};

export type VariableDefinition<A extends Record<string, unknown>> = {
  [K in keyof A]: Program<A[K]>;
};

export type VariableType<T> = T extends VariableDefinition<infer A> ? A : never;

export const compile = <A extends Record<string, unknown>>(
  variables: VariableDefinition<A>
): GQL.VariableDefinitionNode[] => {
  const result: GQL.VariableDefinitionNode[] = [];
  for (const pname in variables) {
    result.push({
      kind: GQL.Kind.VARIABLE_DEFINITION,
      variable: {
        kind: GQL.Kind.VARIABLE,
        name: {
          kind: GQL.Kind.NAME,
          value: pname,
        },
      },
      type: variables[pname](VariableTypeSemantic),
    });
  }
  return result;
};
