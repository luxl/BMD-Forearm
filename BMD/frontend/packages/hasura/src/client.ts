import { Observable } from "rxjs";
import { QueryDocument, compileQuery, compileSubscription } from "./Document";
import { GraphQLClient, buildGraphQLClient } from "@chongming/rxweb";
import { pipe } from "@chongming/fp";
import { map } from "rxjs/operators";

export interface HasuraClient {
  query<V extends Record<string, unknown>, T>(
    doc: QueryDocument<V, T>,
    variables: V
  ): Observable<T>;
  subscribe<V extends Record<string, unknown>, T>(
    doc: QueryDocument<V, T>,
    variables: V
  ): Observable<T>;
}

export function buildHasuraClient(): Observable<HasuraClient> {
  return pipe(buildGraphQLClient()).then(
    map((c) => {
      
      const r: HasuraClient = {
        query(doc, variables) {
          return pipe(c.query(compileQuery(doc), variables)).then(
            map((x) => (x as any).data) // TODO: improve this any
          ).done;
        },
        subscribe(doc, variables) {
          return pipe(c.subscribe(compileSubscription(doc), variables)).then(
            map((x) => (x as any).data) // TODO: improve this any
          ).done;
        },
      };
      return r;
    })
  ).done;
}
