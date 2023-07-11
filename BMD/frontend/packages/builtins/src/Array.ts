import {
  applicative$,
  apply$,
  chain$,
  curry2,
  curry3,
  either,
  functor$,
  HKT1,
  id,
  identity$,
  Kind1,
  monad$,
  Natural,
  option,
  Partial2K1,
  pointed$,
  tuple2,
  flip,
  pipe,
  Predicate,
  NaturalTransformation11,
  eq$,
  lattice$,
  force,
  ord$,
  monoid$,
} from "@chongming/fp";
import { foldable$, traversable$, unfoldable$ } from "@chongming/foldable";
import { nonEmptyArray } from ".";

export interface ReadonlyArrayK1 extends HKT1 {
  readonly R: ReadonlyArray<this[0]>;
}

// instances

export const Pointed: pointed$.Pointed1$<ReadonlyArrayK1> = {
  of: (x) => [x],
};

export const Functor: functor$.Functor1$<ReadonlyArrayK1> = {
  map: (f, fa) => fa.map(f),
};

export const Apply: apply$.Apply1$<ReadonlyArrayK1> =
  apply$.fromAp<ReadonlyArrayK1>(Functor, (fab, fa) =>
    fab.flatMap((f) => fa.map(f))
  );

export const Monad: monad$.Monad1$<ReadonlyArrayK1> = {
  of: Pointed.of,
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: (f, fa) => fa.flatMap(f),
};

export const ApplyZip: apply$.Apply1$<ReadonlyArrayK1> = apply$.fromLift2(
  Functor,
  (f, fa, fb) => {
    const out: ReturnType<typeof f>[] = [];
    const n = Math.min(fa.length, fb.length);
    for (let i = 0; i < n; i++) {
      out.push(f(fa[i]!, fb[i]!));
    }
    return out;
  }
);

export const Applicative: applicative$.Applicative1$<ReadonlyArrayK1> = {
  of: Pointed.of,
  map: Functor.map,
  lift2: Apply.lift2,
  ap: Apply.ap,
};

export const Chain: chain$.Chain1$<ReadonlyArrayK1> = {
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: Monad.chain,
};

export const Unfoldable: unfoldable$.Unfoldable1$<ReadonlyArrayK1> = force(
  () => {
    const defImpl = unfoldable$.fromUnfold<ReadonlyArrayK1>(
      <B, A>(b: B, g: (b: B) => option.Option<[A, B]>) => {
        const r: A[] = [];
        let ob = g(b);
        while (option.isSome(ob)) {
          const [a, b] = option.unsafeValue(ob);
          r.push(a);
          ob = g(b);
        }
        return r;
      }
    );
    const r: unfoldable$.Unfoldable1$<ReadonlyArrayK1> = {
      ...defImpl,
      empty: () => theEmpty,
      singleton: (x) => [x],
      replicate: (size, value) => {
        const r: typeof value[] = [];
        for (let i = 0; i < size; i++) {
          r.push(value);
        }
        return r;
      },
    };
    return r;
  }
);

export const Foldable: foldable$.Foldable1$<ReadonlyArrayK1> = {
  foldl: (f, b, fa) => {
    return fa.reduce(f, b);
  },
  foldr: (f, b, fa) => fa.reduceRight((b, a) => f(a, b), b),
  foldMap: ($, f, fa) => fa.map(f).reduce($.concat, $.zero),
};

export const Traversable: traversable$.Traversable1$<ReadonlyArrayK1> =
  traversable$.fromTraverse(
    Functor,
    Foldable,
    <M extends HKT1, A, B>(
      $: applicative$.Applicative1$<M>,
      f: (a: A) => Kind1<M, B>,
      ta: readonly A[]
    ) =>
      ta.reduce((p, c) => $.ap($.map(flip(append), p), f(c)), $.of(empty<A>()))
  );

// constructors

export const of = Pointed.of;

const theEmpty: readonly never[] = [];

export const empty = <A>(): readonly A[] => theEmpty;

export const makeBy =
  <A>(f: (i: Natural) => A) =>
  (length: number): ReadonlyArray<A> => {
    const l = Math.max(0, Math.ceil(length));
    const out: A[] = [];
    for (let i = 0; i < l; i++) {
      out.push(f(i as Natural));
    }
    return out;
  };

export const replicate = <A>(n: number, a: A) => makeBy(() => a)(n);

export const range = (start: Natural, end: Natural, step: Natural) =>
  Unfoldable.unfold(start, (v) => {
    if (v === end) {
      return option.none<[Natural, Natural]>();
    } else {
      return option.some(tuple2(v, (v + step) as Natural));
    }
  });

// deconstructors

export const size = <A>(xs: readonly A[]): Natural => xs.length as Natural;

export const isEmpty = <A>(as: readonly A[]): as is [] => as.length === 0;

export const isOutOfBound =
  (i: number) =>
  <A>(as: readonly A[]) =>
    as.length > i;

export const head = <A>(xs: readonly A[]): option.Option<A> => {
  if (isEmpty(xs)) {
    return option.none();
  } else {
    return option.some(xs[0]!);
  }
};

export const last = <A>(xs: readonly A[]): option.Option<A> => {
  if (isEmpty(xs)) {
    return option.none();
  } else {
    return option.some(xs[xs.length - 1]!);
  }
};

export const init = <A>(xs: readonly A[]): option.Option<readonly A[]> => {
  if (isEmpty(xs)) {
    return option.none();
  } else {
    return option.some(xs.slice(0, xs.length - 1));
  }
};

export const tail = <A>(xs: readonly A[]): option.Option<readonly A[]> => {
  if (isEmpty(xs)) {
    return option.none();
  } else {
    return option.some(xs.slice(1));
  }
};

export const lookup = <A>(xs: readonly A[], i: Natural): option.Option<A> => {
  if (isOutOfBound(i)(xs)) {
    return option.none();
  } else {
    return option.some(xs[i]!);
  }
};

export const updateAt =
  <A>(i: Natural, a: A) =>
  (xs: readonly A[]): option.Option<readonly A[]> => {
    if (i < xs.length) {
      const res = [...xs];
      res[i] = a;
      return option.some(res);
    } else {
      return option.none();
    }
  };

export const find =
  <A>(p: Predicate<A>) =>
  (xs: readonly A[]): option.Option<A> => {
    for (let i = 0; i < xs.length; i++) {
      if (p(xs[i]!)) {
        return option.some(xs[i]!);
      }
    }
    return option.none();
  };

export const elem =
  <A>(p: Predicate<A>) =>
  (xs: readonly A[]): boolean =>
    pipe(xs).then(find(p)).then(option.isSome).done;

export const foldl = curry3(Foldable.foldl);

export const join =
  (sep: string) =>
  (xs: readonly string[]): string =>
    xs.join(sep);

// combinators

export const chain = curry2(Chain.chain);

export const prepend =
  <A>(head: A) =>
  (tail: readonly A[]): readonly A[] =>
    [head, ...tail];

export const append =
  <A>(end: A) =>
  (init: readonly A[]): readonly A[] =>
    [...init, end];

export const traverse = curry3(Traversable.traverse);

export const takeLeft =
  (n: number) =>
  <A>(as: readonly A[]): readonly A[] =>
    as.slice(0, n);

export const takeRight =
  (n: number) =>
  <A>(as: readonly A[]): readonly A[] =>
    as.slice(-n);

export const scanLeft =
  <A, B>(b: B, f: (b: B, a: A) => B) =>
  (as: readonly A[]): nonEmptyArray.NonEmptyArray<B> => {
    const len = as.length;
    const out = new Array<B>(len + 1);
    out[0] = b;
    for (let i = 0; i < len; i++) {
      out[i + 1] = f(out[i]!, as[i]!);
    }
    return nonEmptyArray.unsafeCoerce(out);
  };

export function takeLeftWhile<A>(
  predicate: Predicate<A>
): (as: readonly A[]) => readonly A[] {
  return (as: readonly A[]): readonly A[] => {
    const out: Array<A> = [];
    for (const a of as) {
      if (!predicate(a)) {
        break;
      }
      out.push(a);
    }
    return out;
  };
}

export const compact = <A>(xs: readonly option.Option<A>[]): readonly A[] =>
  xs.flatMap((x) =>
    option.unbuild(x, {
      Some: (value) => of(value),
      None: () => empty(),
    })
  );

// natural transformations

export const fromIdentity: NaturalTransformation11<
  identity$.IdentityK1,
  ReadonlyArrayK1
> = of;

export const fromOption: NaturalTransformation11<
  option.OptionK1,
  ReadonlyArrayK1
> = <A>(fa: option.Option<A>) =>
  option.unbuild(fa, {
    Some: (value) => of(value),
    None: () => empty<A>(),
  });

export const fromEither =
  <L>(): NaturalTransformation11<
    Partial2K1<either.EitherK2, L>,
    ReadonlyArrayK1
  > =>
  <R>(e: either.Either<L, R>): readonly R[] =>
    either.unbuild<L, R, readonly R[]>(e, {
      Left: () => empty(),
      Right: (value) => of(value),
    });

export const fromFoldable = <F extends HKT1, A>(
  $: foldable$.Foldable1$<F>,
  ta: Kind1<F, A>
): readonly A[] => $.foldl((xs, a) => append(a)(xs), empty(), ta);

// utilities

export const mapWithIndex =
  <A, B>(f: (x: A, i: Natural) => B) =>
  (xs: readonly A[]): readonly B[] =>
    xs.map((x, i) => f(x, i as Natural));

export const concat =
  <A>(snd: readonly A[]) =>
  (fst: readonly A[]): readonly A[] =>
    fst.concat(snd);

// instances

export const map = curry2(Functor.map);

const ZipApply: apply$.Apply1$<ReadonlyArrayK1> = {
  map: Functor.map,
  ap: <A, B>(fab: readonly ((a: A) => B)[], fa: readonly A[]) => {
    const result: B[] = [];
    for (let i = 0; i < Math.min(fab.length, fa.length); i++) {
      result.push(fab[i]!(fa[i]!));
    }
    return result;
  },
  lift2: <A, B, C>(
    f: (a: A, b: B) => C,
    fa: readonly A[],
    fb: readonly B[]
  ): readonly C[] => {
    const result: C[] = [];
    for (let i = 0; i < Math.min(fa.length, fb.length); i++) {
      result.push(f(fa[i]!, fb[i]!));
    }
    return result;
  },
};

export const zip =
  <A>(as: readonly A[]) =>
  <B>(bs: readonly B[]): readonly [A, B][] =>
    ZipApply.lift2(tuple2, as, bs);

export const zipN = apply$.makeZip1(ZipApply);

// should be same to (p) => (xs) => pipe(xs).then(map(p)).then(boolean.all(Foldable))
export const all =
  <A>(p: Predicate<A>) =>
  (xs: readonly A[]): boolean => {
    for (let x of xs) {
      if (!p(x)) {
        return false;
      }
    }
    return true;
  };

export const any =
  <A>(p: Predicate<A>) =>
  (xs: readonly A[]): boolean => {
    for (let x of xs) {
      if (p(x)) {
        return true;
      }
    }
    return false;
  };

export const exists =
  <A>($: eq$.Eq$<A>) =>
  (x: A) =>
    any<A>((y) => $.equals(x, y));

export const sort =
  <A>($: ord$.Ord$<A>) =>
  (values: readonly A[]): readonly A[] => {
    const r = [...values];
    r.sort($.compare);
    return r;
  };

export function windowLeft<A, B>(
  xs: readonly A[],
  size: Natural,
  select: (vs: readonly A[]) => B
): readonly B[] {
  const r: B[] = [];
  for (let i = 0; i < xs.length; i++) {
    const w: A[] = [];
    for (let j = Math.max(i - size + 1, 0); j <= i; j++) {
      w.push(xs[j]!);
    }
    r.push(select(w));
  }
  return r;
}
