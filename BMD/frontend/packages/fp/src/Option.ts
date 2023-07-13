import {
  applicative$,
  apply$,
  chain$,
  eq$,
  functor$,
  HKT1,
  Kind1,
  mapTo,
  mapToFalse,
  mapToTrue,
  monad$,
  pointed$,
  Unit,
  unit,
  id,
  Guard,
  Lazy,
  mapToNull,
  Predicate,
  TagKey,
  alt$,
  monoid$,
  NaturalTransformation11,
  NullableK1,
  Nullable,
  UndefinedOrK1,
  either,
  EmptyBaseClass,
  pipe,
  Constructor,
} from ".";

export interface OptionU<A> {
  readonly Some: A;
  readonly None: Unit;
}

export type Option<A> =
  | {
      readonly [TagKey]: "Some";
      readonly value: A;
    }
  | {
      readonly [TagKey]: "None";
      readonly value: Unit;
    };

export const some = <A>(value: A): Option<A> => ({
  [TagKey]: "Some",
  value,
});

const theNone: Option<never> = { [TagKey]: "None", value: unit };

export const none = <A>(): Option<A> => theNone;

export function unsafeValue<A>(x: Option<A>): A {
  if (x["_tag"] === "Some") {
    return x.value;
  }
  throw Error("Option.unsafeValue");
}

export interface OptionUK1 extends HKT1 {
  readonly R: OptionU<this[0]>;
}

export interface OptionK1 extends HKT1 {
  readonly R: Option<this[0]>;
}

export const fromNullable = <A>(
  x: A | null | undefined
): Option<NonNullable<A>> => {
  if (x == null) {
    return none();
  } else {
    return some(x as NonNullable<A>);
  }
};

export const fromPredicate =
  <A>(r: Predicate<A>) =>
  (a: A): Option<A> => {
    if (r(a)) {
      return some(a);
    } else {
      return none();
    }
  };

export const fromRefinement =
  <A, B extends A>(r: Guard<A, B>) =>
  (a: A): Option<B> => {
    if (r(a)) {
      return some(a);
    } else {
      return none();
    }
  };

// desctructors

export function unbuild<A, R>(
  e: Option<A>,
  p: {
    Some: (a: A) => R;
    None: (_: Unit) => R;
  }
): R {
  if (e["_tag"] === "Some") {
    return p.Some(e.value);
  } else {
    return p.None(unit);
  }
}

export const isSome = <A>(x: Option<A>): boolean =>
  unbuild(x, { Some: mapToTrue, None: mapToFalse });

export const isNone = <A>(x: Option<A>): boolean =>
  unbuild(x, { Some: mapToFalse, None: mapToTrue });

// utils
export const getOrElse =
  <A>(value: Lazy<A>) =>
  (e: Option<A>): A =>
    unbuild(e, { Some: id, None: value });

export const mapToNone = <A>(): Option<A> => none();

export const map =
  <A, B>(f: (a: A) => B) =>
  (fa: Option<A>): Option<B> =>
    unbuild(fa, {
      Some: (value) => some<B>(f(value)),
      None: () => none(),
    });

export const of = some;

export const ap =
  <A, B>(fab: Option<(a: A) => B>) =>
  (fa: Option<A>): Option<B> => {
    return unbuild(fab, {
      Some: (f) => {
        return unbuild(fa, {
          Some: (value) => some(f(value)),
          None: mapTo(none()),
        });
      },
      None: mapTo(none()),
    });
  };

export const chain =
  <A, B>(f: (a: A) => Option<B>) =>
  (fa: Option<A>): Option<B> =>
    unbuild(fa, {
      Some: (value) => f(value),
      None: mapTo(none()),
    });

// instances

export const Pointed: pointed$.Pointed1$<OptionK1> = {
  of,
};

export const Functor: functor$.Functor1$<OptionK1> = {
  map: <A, B>(f: (a: A) => B, fa: Option<A>): Option<B> =>
    unbuild<A, Option<B>>(fa, {
      Some: (value) => some(f(value)),
      None: mapToNone,
    }),
};

export const Apply: apply$.Apply1$<OptionK1> = apply$.fromAp(
  Functor,
  (fab, fa) => Chain.chain((f) => Chain.map(f, fa), fab)
);

export const Chain: chain$.Chain1$<OptionK1> = {
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: <A, B>(f: (a: A) => Option<B>, fa: Option<A>): Option<B> =>
    unbuild<A, Option<B>>(fa, {
      Some: f,
      None: mapToNone,
    }),
};

function Option$Mixin<TBase extends Constructor>(Base: TBase) {
  return pipe(Base)
    .then(functor$.FunctorMixin<OptionK1>(Functor.map))
    .then(apply$.ApplyMixinFromAp<OptionK1>(Apply.ap))
    .then(
      chain$.ChainMixin<OptionK1>(
        <A, B>(f: (a: A) => Option<B>, fa: Option<A>): Option<B> =>
          unbuild<A, Option<B>>(fa, {
            Some: f,
            None: mapToNone,
          })
      )
    )
    .then(pointed$.PointedMixin<OptionK1>(some)).done;
}

const $ = new (Option$Mixin(EmptyBaseClass))();

const F: applicative$.Applicative1$<OptionK1> = $;

export const Applicative: applicative$.Applicative1$<OptionK1> = {
  of,
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
};

export const Monad: monad$.Monad1$<OptionK1> = {
  of: Pointed.of,
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: Chain.chain,
};

export const Alt: alt$.Alt1$<OptionK1> = {
  map: Functor.map,
  alt: (fa, that) =>
    unbuild(fa, {
      Some: some,
      None: () => that(unit),
    }),
};

export const alt =
  <A>(that: Lazy<Option<A>>) =>
  (oa: Option<A>): Option<A> =>
    Alt.alt(oa, that);

// constrained algebras

export interface Algebra1$<F extends HKT1> {
  readonly option: <A>(a: Kind1<F, A>) => Kind1<F, Option<A>>;
}

export const Eq: Algebra1$<eq$.Eq$K1> = {
  option: (eqA) => ({
    equals: (x, y) =>
      getOrElse<boolean>(mapToFalse)(
        apply$
          .makeZip1(Apply)(x)
          .then(y)
          .with((xv, yv) => eqA.equals(xv, yv))
      ),
  }),
};

export const Monoid = <A>(): monoid$.Monoid$<Option<A>> => ({
  zero: none(),
  concat: (fst, snd) => Alt.alt(fst, () => snd),
});

export const pipe$ = chain$.makePipe1(Chain);
export const zips = apply$.makeZip1(Apply);

// natural transformations

export const toNullable: NaturalTransformation11<OptionK1, NullableK1> = <A>(
  e: Option<A>
): A | null =>
  unbuild<A, A | null>(e, {
    Some: id,
    None: mapToNull,
  });

export const toUndefined: NaturalTransformation11<OptionK1, UndefinedOrK1> = <
  A
>(
  e: Option<A>
): A | undefined =>
  unbuild(e, {
    Some: id,
    None: () => undefined,
  });

// interop

export const fromEither = <L, R>(e: either.Either<L, R>): Option<R> =>
  either.unbuild<L, R, Option<R>>(e, {
    Left: mapToNone,
    Right: some,
  });

export const toEither =
  <L>(left: Lazy<L>) =>
  <R>(e: Option<R>): either.Either<L, R> =>
    unbuild<R, either.Either<L, R>>(e, {
      Some: either.right,
      None: () => either.left(left()),
    });
