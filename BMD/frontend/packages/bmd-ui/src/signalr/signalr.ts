import {
  HubConnectionBuilder,
  IRetryPolicy,
  IStreamSubscriber,
  RetryContext,
} from "@microsoft/signalr"
import { MessagePackHubProtocol } from "@microsoft/signalr-protocol-msgpack"
import { Unsubscribable } from "rxjs"

export const retryPolicy: IRetryPolicy = {
  nextRetryDelayInMilliseconds(retryContext: RetryContext): number | null {
    if (retryContext.previousRetryCount <= 10) {
      return 200
    } else if (retryContext.previousRetryCount <= 20) {
      return 1000
    } else {
      return 2000
    }
  },
}

export const ImageStreamConn = new HubConnectionBuilder()
  .withUrl("/camera")
  .withAutomaticReconnect(retryPolicy)
  .withHubProtocol(new MessagePackHubProtocol())
  .build()
ImageStreamConn.onreconnecting((e: any) =>
  console.error("/camera SignalR reconnecting...", e),
)
ImageStreamConn.start()

export interface SignalrStream<T> {
  subscribe(subscriber: IStreamSubscriber<T>): Unsubscribable
}
