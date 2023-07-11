import { HKT2, Kind2, semigroupoid$ } from "@chongming/fp";

export interface Algebra2$<F extends HKT2>
  extends semigroupoid$.Semigroupoid2$<F> {
  readonly pluck: <A, K extends keyof A & string>(k: K) => Kind2<F, A, A[K]>;
}

export interface Program<A, B> {
  <F extends HKT2>(algebra: Algebra2$<F>): Kind2<F, A, B>;
}

export interface ProgramK2 extends HKT2 {
  readonly R: Program<this[0], this[1]>;
}

export const ProgramSemigroupoid: semigroupoid$.Semigroupoid2$<ProgramK2> = {
  compose: (f, g) => ($) => $.compose(f($), g($)),
};

export interface PluckFluent<A, B> {
  readonly done: Program<A, B>;
  readonly then: <KB extends keyof B & string>(k: KB) => PluckFluent<A, B[KB]>;
  readonly with: <C>(
    f: (p: Program<A, B>) => Program<A, C>
  ) => PluckFluent<A, C>;
}

const build = <A, B>(p: Program<A, B>): PluckFluent<A, B> => ({
  done: p,
  then: (k) => build(($) => $.compose(p, $.pluck(k))),
  with: (f) => build(f(p)),
});

export const prop = <A>(): {
  from: <K extends keyof A & string>(k: K) => PluckFluent<A, A[K]>;
} => ({
  from: (k) => build(($) => $.pluck(k)),
});
