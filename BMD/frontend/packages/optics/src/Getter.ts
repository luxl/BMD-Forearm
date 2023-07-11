import { id, pipe } from "@chongming/fp";
import { forget } from "./internal";
import { optic, iso, lens, fold } from ".";

export type Getter<S, T, A, B> = <R>() => fold.Fold<R, S, T, A, B>;

export function build<S, T, A, B>(to: (s: S) => A): Getter<S, T, A, B> {
  return () => optic._optic((p) => (s) => p(to(s)));
}

// type Forget = b -> a
// type Fold r s t a b = Optic (Forget r) s t a b
// type Getter s t a b = forall r -> Fold r s t a b
//                     = <r>() -> Optic (Forget r) s t a b
//                     = <r>() -> Forget r a b -> Forget r s t
//                     = <r>() -> (a -> r) -> (s -> r)
// let r = a          => <a>() -> (a -> a) -> (s -> a)

export function get<S, T, A, B>(l: Getter<S, T, A, B>): (s: S) => A;
export function get<S, T, A, B>(l: iso.Iso<S, T, A, B>): (s: S) => A;
export function get<S, T, A, B>(l: lens.Lens<S, T, A, B>): (s: S) => A;
export function get<S, T, A, B>(
  l: Getter<S, T, A, B> | iso.Iso<S, T, A, B> | lens.Lens<S, T, A, B>
): (s: S) => A {
  // TODO: remove type assertation below
  const g: fold.Fold<A, S, T, A, B> = (l as lens.Lens<S, T, A, B>)(
    forget.Strong<A>()
  );
  const faab: forget.Forget<A, A, B> = id;
  const fasr: forget.Forget<A, S, A> = g(faab);
  return fasr;
}


export interface Fluent<S, T, A, B> {
  readonly done: Getter<S, T, A, B>;
  readonly then: <AA, BB>(t: Getter<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(
  l: Getter<S, T, A, B>
): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(<R>() => pipe(l<R>()).then(optic.compose(next())).done),
});
