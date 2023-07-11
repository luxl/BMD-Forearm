import { fn, id, identity$, mapTo, Unit } from "@chongming/fp";
import { iso, lens, optic, affine, traversal } from ".";

export type Setter<S, T, A, B> = () => optic.Optic<fn.FnK2, S, T, A, B>;

const ReaderWander: traversal.Wander2$<fn.FnK2> = {
  dimap: fn.Profunctor.dimap,
  first: fn.Strong.first,
  second: fn.Strong.second,
  left: fn.Choice.left,
  right: fn.Choice.right,
  wander: (fab, t) => (s) => t(identity$.Applicative, fab, s),
};

export function modify<S, T, A, B>(
  l: Setter<S, T, A, B>
): (u: (a: A) => B) => (s: S) => T;
export function modify<S, T, A, B>(
  l: traversal.Traversal<S, T, A, B>
): (u: (a: A) => B) => (s: S) => T;
export function modify<S, T, A, B>(
  l: Setter<S, T, A, B> | traversal.Traversal<S, T, A, B>
): (u: (a: A) => B) => (s: S) => T {
  return l(ReaderWander);
}

export function set<S, T, A, B>(l: Setter<S, T, A, B>): (b: B) => (s: S) => T;
export function set<S, T, A, B>(
  l: traversal.Traversal<S, T, A, B>
): (b: B) => (s: S) => T;
export function set<S, T, A, B>(
  l: Setter<S, T, A, B> | traversal.Traversal<S, T, A, B>
): (b: B) => (s: S) => T {
  return (b) => l(ReaderWander)(mapTo(b));
}
