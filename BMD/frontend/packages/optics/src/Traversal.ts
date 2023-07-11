import {
  applicative$,
  choice$,
  HKT1,
  HKT2,
  Kind1,
  Kind2,
  strong$,
  pipe,
} from "@chongming/fp";
import { traversable$ } from "@chongming/foldable";
import { Optic, _optic, compose } from "./Optic";

export interface Wander2$<P extends HKT2>
  extends strong$.Strong2$<P>,
    choice$.Choice2$<P> {
  readonly wander: <S, T, A, B>(
    pab: Kind2<P, A, B>,
    f: <F extends HKT1>(
      $: applicative$.Applicative1$<F>,
      f: (a: A) => Kind1<F, B>,
      s: S
    ) => Kind1<F, T>
  ) => Kind2<P, S, T>;
}

export type Traversal<S, T, A, B> = <P extends HKT2>(
  $: Wander2$<P>
) => Optic<P, S, T, A, B>;

export function traversed<T extends HKT1, A, B>(
  T$: traversable$.Traversable1$<T>
): Traversal<Kind1<T, A>, Kind1<T, B>, A, B> {
  return ($) => _optic((pab) => $.wander(pab, T$.traverse));
}

export interface Fluent<S, T, A, B> {
  readonly done: Traversal<S, T, A, B>;
  readonly then: <AA, BB>(t: Traversal<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(
  l: Traversal<S, T, A, B>
): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(($) => pipe(l($)).then(compose(next($))).done),
});
