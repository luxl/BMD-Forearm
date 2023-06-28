import {IRetryPolicy, RetryContext} from "@microsoft/signalr";

export const retryPolicy: IRetryPolicy = {
  nextRetryDelayInMilliseconds(retryContext: RetryContext): number | null {
    if (retryContext.previousRetryCount <= 10) {
      return 200;
    }else if (retryContext.previousRetryCount <=20) {
      return 1000;
    }else {
      return 2000;
    }
  }
}
