import { option } from "@chongming/fp";
import { buildHasuraClient, HasuraClient } from "@chongming/hasura";
import { document as hdoc } from "@chongming/hasura";
import { useEffect } from "react";
import { createContext, useContext, useState } from "react";
import { Observable } from "rxjs";

export const HasuraClientContext = createContext<Observable<HasuraClient>>(
  buildHasuraClient()
);

export function useHasuraClient(): Observable<HasuraClient> {
  return useContext(HasuraClientContext);
}
