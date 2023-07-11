import { Observable, ObservableInput, using as using_ } from "rxjs";
export function using<T extends { unsubscribe: () => void }, R>(
  resourceFactory: () => T,
  observableFactory: (s: T) => ObservableInput<R>
) {
  return using_(resourceFactory, (s) => observableFactory(s as T));
}
