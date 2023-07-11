import { HubConnectionBuilder, HubConnection } from "@microsoft/signalr";
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack";
import { decode, decodeMulti } from "@msgpack/msgpack";
import {
  defer,
  fromEvent,
  NEVER,
  Observable,
  of,
  ReplaySubject,
  Subject,
  using,
} from "rxjs";
import { map, share, concatWith } from "rxjs/operators";
import { pipe } from "@chongming/fp";
import {IRetryPolicy, RetryContext} from "@microsoft/signalr/src/IRetryPolicy";

export interface SignalRClient {
  connection: HubConnection;
  listen(channel: string): Observable<unknown>;
  listenJSON<T = unknown>(channel: string): Observable<T>;
}

interface SignalRConnectionResource {
  readonly connection: HubConnection;
  readonly unsubscribe: () => void;
}

const retryPolicy: IRetryPolicy = {
  nextRetryDelayInMilliseconds(retryContext: RetryContext): number | null {
    if (retryContext.previousRetryCount <= 10) {
      return 200;
    }else if (retryContext.previousRetryCount <=20) {
      return 1000;
    }else {
      return 3000;
    }
  }
}

// TODO: 添加connection本身的close等事件的监听和响应
// TODO: 添加接收到的JSON消息的校验
export function buildSignalRClient(url: string): Observable<SignalRClient> {
  return pipe(
    using(
      () => {
        const connection = new HubConnectionBuilder()
          .withAutomaticReconnect(retryPolicy)
          .withUrl(url)
          .withHubProtocol(new MessagePackHubProtocol())
          .build();
        connection.onreconnecting((e) => console.warn("SignalR reconnecting..."));
        const r: SignalRConnectionResource = {
          connection,
          unsubscribe() {
            connection.stop().catch((e) => {
              console.error(e);
            });
          },
        };
        return r;
      },
      (r) => {
        const { connection } = r as SignalRConnectionResource;
        const decoder = new TextDecoder();
        const c: SignalRClient = {
          connection,
          listen(channel) {
            return fromEvent(connection, channel);
          },
          listenJSON(channel) {
            return pipe(c.listen(channel))
              .then(map((msg) => decoder.decode(msg as Uint8Array)))
              .then(map((x) => JSON.parse(x))).done;
          },
        };
        return pipe(
          defer(() => {
            return connection.start();
          })
        )
          .then(concatWith(NEVER))
          .then(map(() => c)).done;
      }
    )
  ).then(share({ connector: () => new ReplaySubject(1) })).done;
}
