import { option, pipe } from "@chongming/fp";
import { DocumentNode, GraphQLError, print } from "graphql";
import {
  Observable,
  defer,
  Subject,
  SubscriptionLike,
  of,
  EMPTY,
  merge,
  ReplaySubject, catchError, retry, tap, retryWhen,
} from "rxjs";
import { webSocket, WebSocketSubject } from "rxjs/webSocket";
import { filter, map, share, switchMap, takeUntil } from "rxjs/operators";
import { post } from "./http";
import * as uuid from "uuid";

interface ConnectionInitMessage {
  readonly type: "connection_init";
}

const connectionInit: ConnectionInitMessage = {
  type: "connection_init",
};

interface ConnectionAckMessage {
  readonly type: "connection_ack";
}

function isConnectionAck(x: GraphQLMessage): x is ConnectionAckMessage {
  return x.type === "connection_ack";
}

interface DataMessage {
  readonly id: string;
  readonly type: "data";
  readonly payload: unknown;
}

interface SubscribeMessage {
  id: string;
  type: "subscribe";
  payload: {
    query: string;
    variables?: unknown;
  };
}

function subscribe(
  id: string,
  query: string,
  variables?: unknown
): SubscribeMessage {
  return {
    id,
    type: "subscribe",
    payload: {
      query,
      variables,
    },
  };
}

interface PingMessage {
  readonly type: "ping";
}

function isPing(x: GraphQLMessage): x is PingMessage {
  return x.type === "ping";
}

interface PongMessage {
  readonly type: "pong";
}

const pong: PongMessage = {
  type: "pong",
};

interface CompleteMessage {
  readonly id: string;
  readonly type: "complete";
}

function complete(id: string): CompleteMessage {
  return {
    id,
    type: "complete",
  };
}

interface ErrorMessage {
  id: string;
  type: "error";
  payload: readonly GraphQLError[];
}

function isIdentifiedMessage(
  x: GraphQLMessage
): x is DataMessage | CompleteMessage | ErrorMessage {
  return x.type === "data" || x.type === "error" || x.type === "complete";
}

type GraphQLMessage =
  | ConnectionInitMessage
  | ConnectionAckMessage
  | PingMessage
  | PongMessage
  | SubscribeMessage
  | DataMessage
  | ErrorMessage
  | CompleteMessage;

export interface GraphQLClient {
  query(doc: DocumentNode | string, variables: unknown): Observable<unknown>;
  subscribe(
    doc: DocumentNode | string,
    variables: unknown
  ): Observable<unknown>;
}

// 构造默认host的GraphQLClient
// 返回Observable<GraphQLClient>的原因是：
// 1. 建立websocket连接，需要等待服务端返回ack，使用Observable套一层可以避免手动管理开始连接的逻辑
// 2. 使用Observable套一层可以给调用方暴露websocket发生了断连的信息
export function buildGraphQLClient(): Observable<GraphQLClient> {
  const url = "/v1/graphql";
  const ws = webSocket<GraphQLMessage>({
    url: `ws://${document.location.host}${url}`,
    protocol: "graphql-ws",
    openObserver: {
      next() {
        ws.next(connectionInit);
      },
      error(e) {
        console.error(e);
      },
    },
  });
  const connected = pipe(ws.asObservable()).then(filter(isConnectionAck)).done;
  const pingPong = pipe(ws.asObservable())
    .then(filter(isPing))
    .then(
      switchMap(() => {
        ws.next(pong);
        return EMPTY as Observable<GraphQLClient>;
      })
    ).done;

  const r: GraphQLClient = {
    query(doc, variables) {
      return pipe(
        defer(() => {
          const body = typeof doc === "string" ? doc : print(doc);
          return fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              query: body,
              variables,
            }),
          });
        })
      ).then(
        switchMap((value) => {
          if (!value.ok) {
            throw new Error(
              `GraphQL Query HTTP Request failed with status code ${value.status}`
            );
          }
          return defer(() => value.json());
        })
      ).done;
    },
    subscribe(doc, variables) {
      const mid = uuid.v4();
      const q = typeof doc === "string" ? doc : print(doc);
      return ws
        .multiplex(
          () => subscribe(mid, q, variables),
          () => complete(mid),
          (x) => isIdentifiedMessage(x) && x.id === mid
        )
        .pipe(
          share(),
          // TODO: handle complete and error
          map((x) => (x as DataMessage).payload)
        );
    },
  };
  return pipe(connected)
    .then(map(() => r))
    .then((o) => merge(o, pingPong))
    .then(share({ connector: () => new ReplaySubject(1) }))
    .then(retry({delay:2000}))
    .done;
}
