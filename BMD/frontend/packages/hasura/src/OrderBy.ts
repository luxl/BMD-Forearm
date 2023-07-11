import * as GQL from "graphql/language";
import * as P from "./Pluck";
import { HasuraOrderable, ObjectValueNodeFactoryK2 } from "./share";
import { unit, semigroup$ } from "@chongming/fp";
import { array$ } from "@chongming/schemable";
import { array as A } from "@chongming/builtins";

export const ASC = "asc";
export const DESC = "desc";
export type SortOrder = typeof ASC | typeof DESC;

type Path<S> = P.Program<S, HasuraOrderable>;

export interface Algebra<S, A> extends semigroup$.Semigroup$<A> {
  asc: (a: Path<S>) => A;
  desc: (a: Path<S>) => A;
}

export type Program<S> = <A>($: Algebra<S, A>) => A;

export function make<S>(S: Program<S>): Program<S> {
  return S;
}

export const $ = <S>(): Algebra<S, Program<S>> => ({
  asc: (p) => ($) => $.asc(p),
  desc: (p) => ($) => $.desc(p),
  concat: (fst, snd) => ($) => $.concat(fst($), snd($)),
});

export function QueryValueNodes<E>(
  $: P.Algebra2$<ObjectValueNodeFactoryK2>
): Algebra<E, readonly GQL.ObjectValueNode[]> {
  return {
    asc: (p) =>
      A.of(
        p($)({
          kind: GQL.Kind.ENUM,
          value: "asc",
        })
      ),
    desc: (p) =>
      A.of(
        p($)({
          kind: GQL.Kind.ENUM,
          value: "desc",
        })
      ),
    concat: (fst, snd) =>
      array$.Semigroup.array<GQL.ObjectValueNode>(unit).concat(fst, snd),
  };
}
