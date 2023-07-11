import * as Q from "./Query";
import * as V from "./Variable";
import * as GQL from "graphql/language";
import { nameNode } from "./share";

export interface QueryDocument<V extends Record<string, unknown>, A> {
  name: string;
  variables: V.VariableDefinition<V>;
  query: Q.Program<V, boolean, A, A>;
}

export const make = <V extends Record<string, unknown>, A>(
  queryDocument: QueryDocument<V, A>
): QueryDocument<V, A> => queryDocument;

export function compileQuery<V extends Record<string, unknown>, A>({
  name,
  variables,
  query,
}: QueryDocument<V, A>): GQL.DocumentNode {
  const Q$ = Q.QueryFieldNodeFactoryAlgebra<V>();
  const QNode = query(Q$)("root");
  if (QNode.selectionSet === undefined) {
    throw new Error("Failed to compile");
  } // TODO: fix this
  return {
    kind: GQL.Kind.DOCUMENT,
    definitions: [
      {
        kind: GQL.Kind.OPERATION_DEFINITION,
        operation: GQL.OperationTypeNode.QUERY,
        name: nameNode(name),
        variableDefinitions: V.compile(variables),
        selectionSet: QNode.selectionSet,
      },
    ],
  };
}

export function compileSubscription<V extends Record<string, unknown>, A>({
  name,
  variables,
  query,
}: QueryDocument<V, A>): GQL.DocumentNode {
  const Q$ = Q.QueryFieldNodeFactoryAlgebra<V>();
  const QNode = query(Q$)("root");
  if (QNode.selectionSet === undefined) {
    throw new Error("Failed to compile");
  } // TODO: fix this
  return {
    kind: GQL.Kind.DOCUMENT,
    definitions: [
      {
        kind: GQL.Kind.OPERATION_DEFINITION,
        operation: GQL.OperationTypeNode.SUBSCRIPTION,
        name: nameNode(name),
        variableDefinitions: V.compile(variables),
        selectionSet: QNode.selectionSet,
      },
    ],
  };
}
