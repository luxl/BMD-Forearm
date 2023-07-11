import { DateTime } from "luxon";
import * as GQL from "graphql/language";
import { constant$, HKT1, HKT2, Partial2K1 } from "@chongming/fp";

export type HasuraOrderable = number | string | DateTime;

export type ObjectValueNodeK1 = Partial2K1<constant$.ConstantK2, GQL.ValueNode>;
export type GraphQLValueNode<T> = GQL.ValueNode;

export type ObjectValueNodeFactory = (
  value: GQL.ValueNode
) => GQL.ObjectValueNode;

export interface ObjectValueNodeFactoryK2 extends HKT2 {
  readonly R: ObjectValueNodeFactory;
}

export type GraphQLFieldNodeFactory = (fieldName: string) => GQL.FieldNode;

export interface GraphQLFieldNodeFactoryK2 extends HKT2 {
  readonly R: GraphQLFieldNodeFactory;
}

export type GraphQLVariableDefinitonNodeFactory = (
  name: string
) => GQL.VariableDefinitionNode[];

export type GraphQLVariableTypeNode<T> = GQL.TypeNode;

export const nameNode = (name: string): GQL.NameNode => ({
  kind: GQL.Kind.NAME,
  value: name,
});
