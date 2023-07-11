// Often called Review in optics libraries
// reverse direction of Getter

import { tagged$ } from "@chongming/fp";
import { optic, iso, prism } from ".";

// type Tagged a b = b

export type CoGetter<S, T, A, B> = () => optic.Optic<
  tagged$.TaggedK2,
  S,
  T,
  A,
  B
>;

export function build<S, T, A, B>(from: (b: B) => T): CoGetter<S, T, A, B> {
  return () => optic._optic(from);
}

// or reverse get
export function coGet<S, T, A, B>(l: CoGetter<S, T, A, B>): (b: B) => T;
export function coGet<S, T, A, B>(l: iso.Iso<S, T, A, B>): (b: B) => T;
export function coGet<S, T, A, B>(l: prism.Prism<S, T, A, B>): (b: B) => T;
export function coGet<S, T, A, B>(
  l: CoGetter<S, T, A, B> | iso.Iso<S, T, A, B> | prism.Prism<S, T, A, B>
): (b: B) => T {
  return l(tagged$.Choice);
}
