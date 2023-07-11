import { HKT2, Kind2 } from "@chongming/fp";
import { ObjectValueNodeFactoryK2 } from "./share";
import * as GQL from "graphql/language";
import { pluck$ } from "@chongming/schemable";

export interface Algebra2$<F extends HKT2> extends pluck$.Algebra2$<F> {
  coerceNullable: <A, B>(
    p: Kind2<F, A, B | null>
  ) => Kind2<F, A, NonNullable<B>>;
}

export interface Program<A, B> {
  <F extends HKT2>($: Algebra2$<F>): Kind2<F, A, B>;
}

export const make = <A, B>(p: Program<A, B>): Program<A, B> => p;

export const coerceNullable =
  <A, B>(p: Program<A, B | null>): Program<A, NonNullable<B>> =>
  ($) =>
    $.coerceNullable(p($));

export interface ProgramK2 extends HKT2 {
  readonly R: Program<this[0], this[1]>;
}

export const ObjectValueNode: Algebra2$<ObjectValueNodeFactoryK2> = {
  compose: (f, g) => (value) => f(g(value)),
  pluck: (key) => (value) => ({
    kind: GQL.Kind.OBJECT,
    fields: [
      {
        kind: GQL.Kind.OBJECT_FIELD,
        name: {
          kind: GQL.Kind.NAME,
          value: key as string,
        },
        value,
      },
    ],
  }),
  coerceNullable: (f) => (value) => f(value),
};

export interface PluckFluent<A, B> {
  readonly done: Program<A, B>;
  readonly then: <K extends keyof B & string>(k: K) => PluckFluent<A, B[K]>;
  readonly with: <C>(
    f: (p: Program<A, B>) => Program<A, C>
  ) => PluckFluent<A, C>;
}

const build = <A, B>(p: Program<A, B>): PluckFluent<A, B> => ({
  done: p,
  then: (kb) => build(($) => $.compose(p($), $.pluck(kb))),
  with: (f) => build(f(p)),
});

export const prop = <A>(): {
  from: <K extends keyof A & string>(k: K) => PluckFluent<A, A[K]>;
} => ({
  from: (k) => build(($) => $.pluck(k)),
});

export type Target<T> = T extends PluckFluent<unknown, infer B> ? B : never;
export type Source<T> = T extends PluckFluent<infer A, unknown> ? A : never;
