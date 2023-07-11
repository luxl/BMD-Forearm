import {
  choice$,
  HKT2,
  id,
  option,
  pipe,
  either,
  mapTo,
  Unit,
  unit,
  Predicate,
  Guard,
  HKT1,
  Real,
} from "@chongming/fp";
import { optic } from ".";

export type Prism<S, T, A, B> = <P extends HKT2>(
  $: choice$.Choice2$<P>
) => optic.Optic<P, S, T, A, B>;

export type PrismC<S, A> = Prism<S, S, A, A>;

export interface PrismCK2 extends HKT2 {
  readonly R: PrismC<this[0], this[1]>;
}

export type TryParse<S, A> = (s: S) => option.Option<A>;

export function build<S, T, A, B>(
  parse: (s: S) => either.Either<T, A>,
  coGet: (b: B) => T
): Prism<S, T, A, B> {
  return ($) =>
    optic._optic(
      (pab) =>
        pipe(pab)
          .then((p) => $.dimap<A, A, B, T>(p, id, coGet))
          .then((p) => $.right<A, T, T>(p))
          .then((p) =>
            $.dimap<S, either.Either<T, A>, either.Either<T, T>, T>(
              p,
              parse,
              either.toUnion
            )
          ).done
    );
}

export function buildC<S, A>(
  getOption: (s: S) => option.Option<A>,
  coGet: (b: A) => S
): PrismC<S, A> {
  return build(
    (s) =>
      option.unbuild(getOption(s), {
        Some: (a) => either.right(a),
        None: () => either.left(s),
      }),
    coGet
  );
}

export interface Fluent<S, T, A, B> {
  readonly done: Prism<S, T, A, B>;
  readonly then: <AA, BB>(t: Prism<A, B, AA, BB>) => Fluent<S, T, AA, BB>;
}

export const pipe$ = <S, T, A, B>(
  l: Prism<S, T, A, B>
): Fluent<S, T, A, B> => ({
  done: l,
  then: (next) => pipe$(($) => pipe(l($)).then(optic.compose(next($))).done),
});

export function filtered<S>(p: Predicate<S>): PrismC<S, S> {
  return build((s) => {
    if (p(s)) {
      return either.right(s);
    } else {
      return either.left(s);
    }
  }, id);
}

export function guarded<S, A extends S>(p: Guard<S, A>): PrismC<S, A> {
  return build((s) => {
    if (p(s)) {
      return either.right(s);
    } else {
      return either.left(s);
    }
  }, id);
}

export function tryParsed<S, A extends S>(tp: TryParse<S, A>): PrismC<S, A> {
  return build(
    (s) =>
      option.unbuild<A, either.Either<S, A>>(tp(s), {
        Some: (a) => either.right(a),
        None: () => either.left(s),
      }),
    id
  );
}

export function some<A, B>(): Prism<option.Option<A>, option.Option<B>, A, B> {
  return build<option.Option<A>, option.Option<B>, A, B>(
    (a) =>
      option.unbuild<A, either.Either<option.Option<B>, A>>(a, {
        Some: either.right,
        None: () => either.left(option.none()),
      }),
    (b) => option.some(b)
  );
}

export function none<A, B>(): Prism<
  option.Option<A>,
  option.Option<B>,
  Unit,
  Unit
> {
  return build(
    (a) =>
      option.unbuild(a, {
        Some: () => either.right(unit),
        None: () => either.left(option.none()),
      }),
    () => option.none()
  );
}

export const someC = <A>() => some<A, A>();
export const noneC = <A>() => none<A, A>();

export function left<A, B, C>(): Prism<
  either.Either<A, C>,
  either.Either<B, C>,
  A,
  B
> {
  return ($) => optic._optic((pab) => $.left(pab));
}
export function right<C, A, B>(): Prism<
  either.Either<C, A>,
  either.Either<C, B>,
  A,
  B
> {
  return ($) => optic._optic((pab) => $.right(pab));
}

export const leftC = <L, R>() => left<L, L, R>();
export const rightC = <L, R>() => right<L, R, R>();

// unknown parsers

export type FromUnknown<A> = PrismC<unknown, A>;
export interface FromUnknownK1 extends HKT1 {
  readonly R: FromUnknown<this[0]>;
}

export const record: FromUnknown<Record<string | number | symbol, unknown>> =
  guarded((u): u is Record<string, unknown> => {
    // TODO: 当前实现参考io-ts的UnknownRecord，但是没有对key是否是string的检查，需要搞清楚是否必要
    return u !== null && typeof u === "object" && !Array.isArray(u);
  });

export const array: FromUnknown<readonly unknown[]> = guarded(
  (a): a is readonly unknown[] => Array.isArray(a)
);

export const boolean: FromUnknown<boolean> = guarded(
  (a): a is boolean => typeof a === "boolean"
);

export const number: FromUnknown<number> = guarded(
  (a): a is number => typeof a === "number"
);

export const string: FromUnknown<string> = guarded(
  (a): a is string => typeof a === "string"
);

export const undefined_: FromUnknown<undefined> = guarded(
  (a): a is undefined => typeof a === "undefined"
);

export const nullable: FromUnknown<null | undefined> = guarded(
  (a): a is null | undefined => a == null
);
