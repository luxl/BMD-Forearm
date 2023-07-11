import { HKT2, Kind2, id } from "@chongming/fp";

export interface Optic<P extends HKT2, S, T, A, B> {
  (pab: Kind2<P, A, B>): Kind2<P, S, T>;
  _TypeLevelHackDoNotUse: (f: (a: A) => B) => (s: S) => T;
}

export type OpticC<P extends HKT2, S, A> = Optic<P, S, S, A, A>;

export const _optic = <P extends HKT2, S, T, A, B>(
  f: (pab: Kind2<P, A, B>) => Kind2<P, S, T>
): Optic<P, S, T, A, B> => f as Optic<P, S, T, A, B>;

export const compose =
  <P extends HKT2, A0, B0, A1, B1, A2, B2>(o01: Optic<P, A1, B1, A0, B0>) =>
  (o12: Optic<P, A2, B2, A1, B1>): Optic<P, A2, B2, A0, B0> =>
    _optic((pab) => o12(o01(pab)));

export interface Re<P extends HKT2, S, T, A, B> {
  (pab: Kind2<P, B, A>): Kind2<P, T, S>;
  _TypeLevelHackDoNotUse: (f: (a: B) => A) => (s: T) => S;
}

export interface ReK2<P extends HKT2, S, T> extends HKT2 {
  readonly R: Re<P, S, T, this[0], this[1]>;
}

export const _re = <P extends HKT2, S, T, A, B>(
  f: (pab: Kind2<P, B, A>) => Kind2<P, T, S>
): Re<P, S, T, A, B> => f as Re<P, S, T, A, B>;

/**
 * Reverse an optic.
 */
export function reverse<P extends HKT2, S, T, A, B>(
  t: Optic<ReK2<P, A, B>, S, T, A, B>
): Optic<P, B, A, T, S> {
  return _optic(t(_re(id)));
}
