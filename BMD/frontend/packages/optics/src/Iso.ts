import {
  eq$,
  functor$,
  HKT1,
  HKT2,
  id,
  Kind1,
  Kind2,
  mapTo,
  option,
  profunctor$,
  curry2,
  flip,
  pipe,
} from "@chongming/fp";
import { exchange } from "./internal";
import { optic } from ".";

export type Iso<S, T, A, B> = <P extends HKT2>(
  $: profunctor$.Profunctor2$<P>
) => optic.Optic<P, S, T, A, B>;

export type IsoC<S, A> = Iso<S, S, A, A>;

/**
 * Create an `Iso` from a pair of isomophism.
 * @param to forward (get) direction
 * @param from backward (set) direction
 */
export function build<S, T, A, B>(
  to: (s: S) => A,
  from: (b: B) => T
): Iso<S, T, A, B> {
  return ($) => optic._optic((pab) => $.dimap(pab, to, from));
}

export function unbuild<S, T, A, B, R>(
  t: Iso<S, T, A, B>,
  f: (to: (s: S) => A, from: (b: B) => T) => R
): R {
  const { from, to } = t(exchange.Profunctor<A, B>())({ from: id, to: id });
  return f(to, from);
}

export const match = flip(curry2(unbuild));

export const mapping =
  <F extends HKT1, G extends HKT1>(
    F$: functor$.Functor1$<F>,
    G$: functor$.Functor1$<G>
  ) =>
  <S, T, A, B>(
    t: Iso<S, T, A, B>
  ): Iso<Kind1<F, S>, Kind1<G, T>, Kind1<F, A>, Kind1<G, B>> =>
    unbuild(t, (to, from) =>
      build(
        (fs) => F$.map(to, fs),
        (gb) => G$.map(from, gb)
      )
    );

export const dimapping =
  <F extends HKT2, G extends HKT2>(
    F$: profunctor$.Profunctor2$<F>,
    G$: profunctor$.Profunctor2$<G>
  ) =>
  <SL, TL, AL, BL, SR, TR, AR, BR>(
    tl: Iso<SL, TL, AL, BL>,
    tr: Iso<SR, TR, AR, BR>
  ): Iso<
    Kind2<F, AL, SR>,
    Kind2<G, BL, TR>,
    Kind2<F, SL, AR>,
    Kind2<G, TL, BR>
  > =>
    unbuild(tl, (sal, btl) =>
      unbuild(tr, (sar, btr) =>
        build(
          (s) => F$.dimap(s, sal, sar),
          (b) => G$.dimap(b, btl, btr)
        )
      )
    );

/**
 * Create an isomophic between `Option<A>` and `A` by providing a default value
 */
export function getOrElse<A>(
  $: eq$.Eq$<A>
): (a: A) => IsoC<option.Option<A>, A> {
  return (a) =>
    build(option.getOrElse(mapTo(a)), (a_) =>
      $.equals(a, a_) ? option.none() : option.some(a_)
    );
}

export interface Fluent<S, T, A, B> {
  readonly done: Iso<S, T, A, B>;
  readonly then: <AA, BB>(t: Iso<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(l: Iso<S, T, A, B>): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(($) => pipe(l($)).then(optic.compose(next($))).done),
});

export const same = <A>(): IsoC<A, A> => build(id, id);


