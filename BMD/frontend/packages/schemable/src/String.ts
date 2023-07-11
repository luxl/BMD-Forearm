import {
  eq$,
  HKT1,
  Kind1,
  NaturalTransformation11,
  Partial2K1,
} from "@chongming/fp";
import { iso, prism } from "@chongming/optics";
import { DateTime } from "luxon";
import * as uuid from "uuid";
import { fake$ } from ".";

export type UUID = string & { readonly UUID: void };
export type TimeStampISO8601 = string & {
  readonly TimeStampISO8601: void;
};

export interface Algebra1$<F extends HKT1> {
  readonly uuid: Kind1<F, UUID>;
  readonly timestampISO8601: Kind1<F, TimeStampISO8601>;
  readonly string: Kind1<F, string>;
}

export type Program<A> = <F extends HKT1>($: Algebra1$<F>) => Kind1<F, A>;
export const make = <A>(P: Program<A>): Program<A> => P;

export interface ProgramK1 extends HKT1 {
  readonly R: Program<this[0]>;
}

export const $: Algebra1$<ProgramK1> = {
  uuid: ($) => $.uuid,
  timestampISO8601: ($) => $.timestampISO8601,
  string: ($) => $.string,
};

export const eta = <F extends HKT1, G extends HKT1>(
  t: NaturalTransformation11<F, G>,
  $: Algebra1$<F>
): Algebra1$<G> => ({
  uuid: t($.uuid),
  timestampISO8601: t($.uuid),
  string: t($.string),
});

const SEq: eq$.Eq$<string> = {
  equals: (x, y) => x === y,
};

export const Eq: Algebra1$<eq$.Eq$K1> = {
  uuid: SEq,
  timestampISO8601: SEq,
  string: SEq,
};

export const PrismFromString: Algebra1$<Partial2K1<prism.PrismCK2, string>> = {
  uuid: prism.guarded((s): s is UUID => uuid.validate(s)),
  timestampISO8601: prism.guarded(
    (s): s is TimeStampISO8601 => DateTime.fromISO(s).isValid
  ),
  string: iso.same(),
};

export const PrismFromUnknown: Algebra1$<prism.FromUnknownK1> = eta(
  (p) => prism.pipe$(prism.string).then(p).done,
  PrismFromString
);

export const Fake: Algebra1$<fake$.Fake$K1> = {
  string: fake$.of("A Random String"),
  timestampISO8601: {
    sample: () => {
      return DateTime.now().toISO() as TimeStampISO8601;
    },
  },
  uuid: { sample: () => uuid.v4() as UUID },
};

export const randomUUID = (): UUID => uuid.v4() as UUID;
export const nilUUID = (): UUID => uuid.NIL as UUID;

export function timestampISO8601(t: DateTime): TimeStampISO8601 {
  return t.toISO() as TimeStampISO8601;
}
