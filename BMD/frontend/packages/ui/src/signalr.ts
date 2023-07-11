import { buildSignalRClient, SignalRClient } from "@chongming/rxweb";
import { FC } from "react";
import { createElement } from "react";
import { useContext } from "react";
import { createContext } from "react";
import { EMPTY, Observable } from "rxjs";

export const SignalRClientContext =
  createContext<Observable<SignalRClient>>(EMPTY);

export function useSignalRClient() {
  return useContext(SignalRClientContext);
}

export const SignalRSerivce: FC<{ url: string }> = ({ url, children }) => {
  return createElement(
    SignalRClientContext.Provider,
    {
      value: buildSignalRClient(url),
    },
    children
  );
};
