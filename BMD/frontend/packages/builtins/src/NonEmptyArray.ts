import {
  option,
  eq$,
  HKT1,
  ord$,
  pipe,
  pointed$,
  semigroup$,
} from "@chongming/fp";

// -------------------------------------------------------------------------------------
// model
// -------------------------------------------------------------------------------------

export type NonEmptyArray<A> = readonly A[] & readonly [A, ...A[]];
type NonEmptyMutableArray<A> = [A, ...A[]];

export interface NonEmptyArrayK1 extends HKT1 {
  readonly R: NonEmptyArray<this[0]>;
}

export const head = <A>(as: NonEmptyArray<A>): A => as[0];
export const tail = <A>(as: NonEmptyArray<A>): readonly A[] => as.slice(1);

export const size = <A>(as: NonEmptyArray<A>) => as.length;
export const isOutOfBound = <A>(i: number, as: NonEmptyArray<A>): boolean =>
  i < 0 || i >= as.length;

/**
 * internal function to coerce array to non-empty readonly array
 * before call to this function,
 * * please check array reference is not used after call to this function
 * * please check array is non empty
 */
export const unsafeCoerce = <A>(xs: A[]): NonEmptyArray<A> =>
  xs as [A, ...A[]] as NonEmptyArray<A>;

/**
 * Remove duplicates from a `NonEmptyArray`, keeping the first occurrence of an element.
 *
 * @example
 * import { uniq } from 'fp-ts/NonEmptyArray'
 * import * as N from 'fp-ts/number'
 *
 * assert.deepStrictEqual(uniq(N.Eq)([1, 2, 1]), [1, 2])
 *
 * @category combinators
 * @since 2.11.0
 */
export const uniq =
  <A>(E: eq$.Eq$<A>) =>
  (as: NonEmptyArray<A>): NonEmptyArray<A> => {
    if (as.length === 1) {
      return as;
    }
    const out: Array<A> = [head(as)];
    const rest = tail(as);
    for (const a of rest) {
      if (out.every((o) => !E.equals(o, a))) {
        out.push(a);
      }
    }
    return out as unknown as NonEmptyArray<A>;
  };

/**
 * Builds a `NonEmptyArray` from an `Array` returning `none` if `as` is an empty array
 *
 * @category constructors
 * @since 2.0.0
 */
export const fromArray = <A>(
  as: readonly A[]
): option.Option<NonEmptyArray<A>> =>
  as.length > 0 ? option.some(unsafeCoerce(as.slice(0))) : option.none();

/**
 * make an array with Math.max(1, Math.ceil(length)) elements
 *
 */
export const makeBy =
  <A>(f: (i: number) => A) =>
  (length: number): NonEmptyArray<A> => {
    const l = Math.max(1, Math.ceil(length));
    const out: A[] = [];
    for (let i = 0; i < l; i++) {
      out.push(f(0));
    }
    return unsafeCoerce(out);
  };

/**
 * Create a `NonEmptyArray` containing a value repeated the specified number of times.
 *
 * **Note**. `n` is normalized to a natural number.
 *
 * @example
 * import { replicate } from 'fp-ts/NonEmptyArray'
 * import { pipe } from 'fp-ts/function'
 *
 * assert.deepStrictEqual(pipe(3, replicate('a')), ['a', 'a', 'a'])
 *
 * @category constructors
 * @since 2.11.0
 */
export const replicate = <A>(a: A): ((n: number) => NonEmptyArray<A>) =>
  makeBy(() => a);

// -------------------------------------------------------------------------------------
// destructors
// -------------------------------------------------------------------------------------

/**
 * Return the tuple of the `head` and the `tail`.
 *
 * @example
 * import { unprepend } from 'fp-ts/NonEmptyArray'
 *
 * assert.deepStrictEqual(unprepend([1, 2, 3]), [1, [2, 3]])
 *
 * @category destructors
 * @since 2.9.0
 */
export const unprepend = <A>(as: NonEmptyArray<A>): [A, readonly A[]] => {
  const [hd, ...tl] = as;
  return [hd, tl];
};

/**
 * Return the tuple of the `init` and the `last`.
 *
 * @example
 * import { unappend } from 'fp-ts/NonEmptyArray'
 *
 * assert.deepStrictEqual(unappend([1, 2, 3, 4]), [[1, 2, 3], 4])
 *
 * @category destructors
 * @since 2.9.0
 */
export const unappend = <A>(as: NonEmptyArray<A>): [readonly A[], A] => {
  const is: A[] = [];
  const la: A = as[as.length - 1]!;
  for (let i = 0; i < as.length - 2; i++) {
    is.push(as[i]!);
  }
  return [is, la];
};

// -------------------------------------------------------------------------------------
// combinators
// -------------------------------------------------------------------------------------

export const append =
  <A>(a: A) =>
  (as: NonEmptyArray<A>): NonEmptyArray<A> =>
    unsafeCoerce([...as, a]);

export const prepend =
  <A>(a: A) =>
  (as: NonEmptyArray<A>): NonEmptyArray<A> =>
    [a, ...as];

export const concat = <A>(fst: NonEmptyArray<A>, snd: NonEmptyArray<A>) =>
  fst.concat(snd);

/**
 * @category combinators
 * @since 2.0.0
 */
export const reverse = <A>(as: NonEmptyArray<A>): NonEmptyArray<A> =>
  unsafeCoerce(as.slice(0).reverse());

/**
 * Group equal, consecutive elements of an array into non empty arrays.
 *
 * @example
 * import { group } from 'fp-ts/NonEmptyArray'
 * import * as N from 'fp-ts/number'
 *
 * assert.deepStrictEqual(group(N.Ord)([1, 2, 1, 1]), [
 *   [1],
 *   [2],
 *   [1, 1]
 * ])
 *
 * @category combinators
 * @since 2.0.0
 */
export function group<B>(E: eq$.Eq$<B>): {
  <A extends B>(as: NonEmptyArray<A>): NonEmptyArray<NonEmptyArray<A>>;
  <A extends B>(as: Array<A>): Array<NonEmptyArray<A>>;
};
export function group<A>(
  E: eq$.Eq$<A>
): (as: Array<A>) => Array<NonEmptyArray<A>> {
  return (as) => {
    const len = as.length;
    if (len === 0) {
      return [];
    }
    const out: Array<NonEmptyArray<A>> = [];
    let head: A = as[0]!;
    let nea: [A] = [head];
    for (let i = 1; i < len; i++) {
      const a = as[i]!;
      if (E.equals(a, head)) {
        nea.push(a);
      } else {
        out.push(nea);
        head = a;
        nea = [head];
      }
    }
    out.push(nea);
    return out;
  };
}

/**
 * Splits an array into sub-non-empty-arrays stored in an object, based on the result of calling a `string`-returning
 * function on each element, and grouping the results according to values returned
 *
 * @example
 * import { groupBy } from 'fp-ts/NonEmptyArray'
 *
 * assert.deepStrictEqual(groupBy((s: string) => String(s.length))(['a', 'b', 'ab']), {
 *   '1': ['a', 'b'],
 *   '2': ['ab']
 * })
 *
 * @category combinators
 * @since 2.0.0
 */
export const groupBy =
  <A>(f: (a: A) => string) =>
  (as: readonly A[]): Record<string, NonEmptyArray<A>> => {
    const out: Record<string, [A, ...A[]]> = {};
    for (const a of as) {
      const k = f(a);
      if (out.hasOwnProperty(k)) {
        out[k]!.push(a);
      } else {
        out[k] = [a];
      }
    }
    return out;
  };

/**
 * @category combinators
 * @since 2.0.0
 */
export const sort =
  <B>(O: ord$.Ord$<B>) =>
  <A extends B>(as: NonEmptyArray<A>): NonEmptyArray<A> =>
    as.slice().sort(O.compare) as any;

/**
 * @category combinators
 * @since 2.0.0
 */
export const insertAt =
  <A>(i: number, a: A) =>
  (as: NonEmptyArray<A>): option.Option<NonEmptyArray<A>> => {
    if (isOutOfBound(i, as)) {
      return option.none();
    } else {
      const result: A[] = [...as.slice(0, i), a, ...as.slice(i)];
      return option.some(unsafeCoerce(result));
    }
  };

/**
 * @category combinators
 * @since 2.0.0
 */
export const updateAt = <A>(
  i: number,
  a: A
): ((as: NonEmptyArray<A>) => option.Option<NonEmptyArray<A>>) =>
  modifyAt(i, () => a);

/**
 * @category combinators
 * @since 2.0.0
 */
export const modifyAt =
  <A>(i: number, f: (a: A) => A) =>
  (as: NonEmptyArray<A>): option.Option<NonEmptyArray<A>> => {
    if (i < as.length) {
      return option.some(
        as.map((v, j) => (j === i ? f(v) : v)) as [
          A,
          ...A[]
        ] as NonEmptyArray<A>
      );
    } else {
      return option.none();
    }
  };

/**
 * @category Pointed
 * @since 2.0.0
 */
export const of: pointed$.Pointed1$<NonEmptyArrayK1>["of"] = (a) => [a];

/**
 * @category combinators
 * @since 2.5.1
 */
export const zipWith = <A, B, C>(
  as: NonEmptyArray<A>,
  bs: NonEmptyArray<B>,
  f: (a: A, b: B) => C
): NonEmptyArray<C> => {
  const cs: C[] = [];
  const len = Math.min(as.length, bs.length);
  for (let i = 0; i < len; i++) {
    cs[i] = f(as[i]!, bs[i]!);
  }
  return unsafeCoerce(cs);
};

/**
 * @category combinators
 * @since 2.5.1
 */
export function zip<B>(
  bs: NonEmptyArray<B>
): <A>(as: NonEmptyArray<A>) => NonEmptyArray<[A, B]> {
  return (as) => zipWith(as, bs, (a, b) => [a, b]);
}

/**
 * @category combinators
 * @since 2.5.1
 */
export const unzip = <A, B>(
  abs: NonEmptyArray<[A, B]>
): [NonEmptyArray<A>, NonEmptyArray<B>] => {
  const fa: A[] = [];
  const fb: B[] = [];
  for (let i = 0; i < abs.length; i++) {
    fa[i] = abs[i]![0];
    fb[i] = abs[i]![1];
  }
  return [unsafeCoerce(fa), unsafeCoerce(fb)];
};

/**
 * Places an element in between members of an array
 *
 * @example
 * import { intersperse } from 'fp-ts/NonEmptyArray'
 *
 * assert.deepStrictEqual(intersperse(9)([1, 2, 3, 4]), [1, 9, 2, 9, 3, 9, 4])
 *
 * @category combinators
 * @since 2.9.0
 */
export const intersperse =
  <A>(middle: A) =>
  (as: NonEmptyArray<A>): NonEmptyArray<A> => {
    const result: Array<A> = [];
    for (let i = 0; i < result.length - 2; i++) {
      result.push(as[i]!);
      result.push(middle);
    }
    result.push(as[as.length - 1]!);
    return unsafeCoerce(result);
  };

/**
 * @category combinators
 * @since 2.0.0
 */
export const foldMapWithIndex =
  <S>($: semigroup$.Semigroup$<S>) =>
  <A>(f: (i: number, a: A) => S) =>
  (fa: NonEmptyArray<A>): S => {
    return fa.map((v, i) => f(i, v)).reduce((p, c) => $.concat(p, c));
  };

/**
 * @category combinators
 * @since 2.0.0
 */
export const foldMap =
  <S>($: semigroup$.Semigroup$<S>) =>
  <A>(f: (a: A) => S) =>
  (fa: NonEmptyArray<A>): S =>
    pipe(fa).then(foldMapWithIndex($)((_, v) => f(v))).done;

/**
 * @category combinators
 * @since 2.10.0
 */
export const chainWithIndex =
  <A, B>(f: (i: number, a: A) => NonEmptyArray<B>) =>
  (as: NonEmptyArray<A>): NonEmptyArray<B> => {
    const out: Array<B> = [];
    for (let i = 0; i < as.length; i++) {
      out.push(...f(i, as[i]!));
    }
    return unsafeCoerce(out);
  };

// /**
//  * @category combinators
//  * @since 2.10.0
//  */
// export const chop =
//   <A, B>(f: (as: NonEmptyArray<A>) => [B, Array<A>]) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<B> => {
//     const [b, rest] = f(as);
//     const out: NonEmptyArray<B> = [b];
//     let next: Array<A> = rest;
//     while (isNonEmpty(next)) {
//       const [b, rest] = f(next);
//       out.push(b);
//       next = rest;
//     }
//     return out;
//   };

// /**
//  * Splits a `NonEmptyArray` into two pieces, the first piece has at least 1 and at max `n` elements.
//  *
//  * @category combinators
//  * @since 2.10.0
//  */
// export const splitAt =
//   (n: number) =>
//   <A>(as: NonEmptyArray<A>): [NonEmptyArray<A>, Array<A>] => {
//     const m = Math.max(1, n);
//     return m >= as.length
//       ? [as, []]
//       : [pipe(($) => $.of(as.slice(1, m)).c(prepend(head(as)))), as.slice(m)];
//   };

// /**
//  * @category combinators
//  * @since 2.10.0
//  */
// // export const chunksOf = (
// //   n: number
// // ): (<A>(as: NonEmptyArray<A>) => NonEmptyArray<NonEmptyArray<A>>) =>
// //   chop(splitAt(n));

// // // -------------------------------------------------------------------------------------
// // // type class members
// // // -------------------------------------------------------------------------------------

// // /**
// //  * Less strict version of [`alt`](#alt).
// //  *
// //  * @category Alt
// //  * @since 2.9.0
// //  */
// // export const altW =
// //   <B>(that: Lazy<NonEmptyArray<B>>) =>
// //   <A>(as: NonEmptyArray<A>): NonEmptyArray<A | B> =>
// //     pipe(as, concatW(that()));

// // /**
// //  * Identifies an associative operation on a type constructor. It is similar to `Semigroup`, except that it applies to
// //  * types of kind `* -> *`.
// //  *
// //  * @category Alt
// //  * @since 2.6.2
// //  */
// // export const alt: <A>(
// //   that: Lazy<NonEmptyArray<A>>
// // ) => (fa: NonEmptyArray<A>) => NonEmptyArray<A> = altW;

// /**
//  * Apply a function to an argument under a type constructor.
//  *
//  * @category Apply
//  * @since 2.0.0
//  */
// export const ap =
//   <A, B>(fab: NonEmptyArray<(a: A) => B>) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<B> =>
//     chain((f: (a: A) => B) => map((a: A) => f(a))(as))(fab);

// /**
//  * Composes computations in sequence, using the return value of one computation to determine the next computation.
//  *
//  * @category Monad
//  * @since 2.0.0
//  */
// export const chain = <A, B>(
//   f: (a: A) => NonEmptyArray<B>
// ): ((ma: NonEmptyArray<A>) => NonEmptyArray<B>) =>
//   chainWithIndex((_, a) => f(a));

// /**
//  * @category Extend
//  * @since 2.0.0
//  */
// export const extend: extend$.Extend1$<NonEmptyArrayK1>["extend"] =
//   <A, B>(f: (as: NonEmptyArray<A>) => B) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<B> => {
//     let next: Array<A> = tail(as);
//     const out: NonEmptyArray<B> = [f(as)];
//     while (isNonEmpty(next)) {
//       out.push(f(next));
//       next = tail(next);
//     }
//     return out;
//   };

// /**
//  * Derivable from `Extend`.
//  *
//  * @category combinators
//  * @since 2.5.0
//  */
// export const duplicate: <A>(
//   ma: NonEmptyArray<A>
// ) => NonEmptyArray<NonEmptyArray<A>> =
//   /*#__PURE__*/
//   extend$(id);

// /**
//  * Derivable from `Chain`.
//  *
//  * @category combinators
//  * @since 2.5.0
//  */
// export const flatten: <A>(
//   mma: NonEmptyArray<NonEmptyArray<A>>
// ) => NonEmptyArray<A> =
//   /*#__PURE__*/
//   bind(id);

// /**
//  * `map` can be used to turn functions `(a: A) => B` into functions `(fa: F<A>) => F<B>` whose argument and return types
//  * use the type constructor `F` to represent some computational context.
//  *
//  * @category Functor
//  * @since 2.0.0
//  */
// export const map = <A, B>(
//   f: (a: A) => B
// ): ((as: NonEmptyArray<A>) => NonEmptyArray<B>) => mapWithIndex((_, a) => f(a));

// /**
//  * @category FunctorWithIndex
//  * @since 2.0.0
//  */
// export const mapWithIndex =
//   <A, B>(f: (i: number, a: A) => B) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<B> => {
//     const out: NonEmptyArray<B> = [f(0, head(as))];
//     for (let i = 1; i < as.length; i++) {
//       out.push(f(i, as[i]!));
//     }
//     return out;
//   };

// /**
//  * @category Foldable
//  * @since 2.0.0
//  */
// export const reduce: <A, B>(
//   b: B,
//   f: (b: B, a: A) => B
// ) => (fa: NonEmptyArray<A>) => B = RNEA.reduce;

// /**
//  * @category FoldableWithIndex
//  * @since 2.0.0
//  */
// export const reduceWithIndex: <A, B>(
//   b: B,
//   f: (i: number, b: B, a: A) => B
// ) => (fa: NonEmptyArray<A>) => B = RNEA.reduceWithIndex;

// /**
//  * @category Foldable
//  * @since 2.0.0
//  */
// export const reduceRight: <A, B>(
//   b: B,
//   f: (a: A, b: B) => B
// ) => (fa: NonEmptyArray<A>) => B = RNEA.reduceRight;

// /**
//  * @category FoldableWithIndex
//  * @since 2.0.0
//  */
// export const reduceRightWithIndex: <A, B>(
//   b: B,
//   f: (i: number, a: A, b: B) => B
// ) => (fa: NonEmptyArray<A>) => B = RNEA.reduceRightWithIndex;

// /**
//  * @since 2.6.3
//  */
// export const traverse: PipeableTraverse1<URI> = <F>(
//   F: ApplicativeHKT<F>
// ): (<A, B>(
//   f: (a: A) => HKT<F, B>
// ) => (as: NonEmptyArray<A>) => HKT<F, NonEmptyArray<B>>) => {
//   const traverseWithIndexF = traverseWithIndex(F);
//   return (f) => traverseWithIndexF((_, a) => f(a));
// };

// /**
//  * @since 2.6.3
//  */
// export const sequence: Traversable1<URI>["sequence"] = <F>(
//   F: ApplicativeHKT<F>
// ): (<A>(as: NonEmptyArray<HKT<F, A>>) => HKT<F, NonEmptyArray<A>>) =>
//   traverseWithIndex(F)((_, a) => a);

// /**
//  * @since 2.6.3
//  */
// export const traverseWithIndex: PipeableTraverseWithIndex1<URI, number> =
//   <F>(F: ApplicativeHKT<F>) =>
//   <A, B>(f: (i: number, a: A) => HKT<F, B>) =>
//   (as: NonEmptyArray<A>): HKT<F, NonEmptyArray<B>> => {
//     let out: HKT<F, NonEmptyArray<B>> = F.map(f(0, head(as)), of);
//     for (let i = 1; i < as.length; i++) {
//       out = F.ap(
//         F.map(out, (bs) => (b: B) => pipe(bs, append(b))),
//         f(i, as[i])
//       );
//     }
//     return out;
//   };

// /**
//  * @since 2.7.0
//  */
// export const extract: coMonad$.Comonad1$<NonEmptyArrayK1>["extract"] = head;

// // -------------------------------------------------------------------------------------
// // instances
// // -------------------------------------------------------------------------------------

// // /**
// //  * @category instances
// //  * @since 2.0.0
// //  */
// // export const Show: <A>(S: show.Show$<A>) => show.Show$<NonEmptyArray<A>> =
// //   RNEA.getShow;

// /**
//  * Builds a `Semigroup` instance for `NonEmptyArray`
//  *
//  * @category instances
//  * @since 2.0.0
//  */
// export const Semigroup = <A = never>(): semigroup$.Semigroup$<
//   NonEmptyArray<A>
// > => ({
//   concat: (fst, snd) => concat(snd)(fst),
// });

// /**
//  * @example
//  * import { getEq } from 'fp-ts/NonEmptyArray'
//  * import * as N from 'fp-ts/number'
//  *
//  * const E = getEq(N.Eq)
//  * assert.strictEqual(E.equals([1, 2], [1, 2]), true)
//  * assert.strictEqual(E.equals([1, 2], [1, 3]), false)
//  *
//  * @category instances
//  * @since 2.0.0
//  */
// export const getEq: <A>(E: Eq<A>) => Eq<NonEmptyArray<A>> = RNEA.getEq;

// /**
//  * @category combinators
//  * @since 2.11.0
//  */
// export const getUnionSemigroup = <A>(E: Eq<A>): Semigroup<NonEmptyArray<A>> => {
//   const unionE = union(E);
//   return {
//     concat: (first, second) => unionE(second)(first),
//   };
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Functor: Functor1<URI> = {
//   URI,
//   map: _map,
// };

// /**
//  * Derivable from `Functor`.
//  *
//  * @category combinators
//  * @since 2.10.0
//  */
// export const flap =
//   /*#__PURE__*/
//   flap_(Functor);

// /**
//  * @category instances
//  * @since 2.10.0
//  */
// export const Pointed: Pointed1<URI> = {
//   URI,
//   of,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const FunctorWithIndex: FunctorWithIndex1<URI, number> = {
//   URI,
//   map: _map,
//   mapWithIndex: _mapWithIndex,
// };

// /**
//  * @category instances
//  * @since 2.10.0
//  */
// export const Apply: Apply1<URI> = {
//   URI,
//   map: _map,
//   ap: _ap,
// };

// /**
//  * Combine two effectful actions, keeping only the result of the first.
//  *
//  * Derivable from `Apply`.
//  *
//  * @category combinators
//  * @since 2.5.0
//  */
// export const apFirst =
//   /*#__PURE__*/
//   apFirst_(Apply);

// /**
//  * Combine two effectful actions, keeping only the result of the second.
//  *
//  * Derivable from `Apply`.
//  *
//  * @category combinators
//  * @since 2.5.0
//  */
// export const apSecond =
//   /*#__PURE__*/
//   apSecond_(Apply);

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Applicative: Applicative1<URI> = {
//   URI,
//   map: _map,
//   ap: _ap,
//   of,
// };

// /**
//  * @category instances
//  * @since 2.10.0
//  */
// export const Chain: Chain1<URI> = {
//   URI,
//   map: _map,
//   ap: _ap,
//   chain: _chain,
// };

// /**
//  * Composes computations in sequence, using the return value of one computation to determine the next computation and
//  * keeping only the result of the first.
//  *
//  * Derivable from `Chain`.
//  *
//  * @category combinators
//  * @since 2.5.0
//  */
// export const chainFirst =
//   /*#__PURE__*/
//   chainFirst_(Chain);

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Monad: Monad1<URI> = {
//   URI,
//   map: _map,
//   ap: _ap,
//   of,
//   chain: _chain,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Foldable: Foldable1<URI> = {
//   URI,
//   reduce: _reduce,
//   foldMap: _foldMap,
//   reduceRight: _reduceRight,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const FoldableWithIndex: FoldableWithIndex1<URI, number> = {
//   URI,
//   reduce: _reduce,
//   foldMap: _foldMap,
//   reduceRight: _reduceRight,
//   reduceWithIndex: _reduceWithIndex,
//   foldMapWithIndex: _foldMapWithIndex,
//   reduceRightWithIndex: _reduceRightWithIndex,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Traversable: Traversable1<URI> = {
//   URI,
//   map: _map,
//   reduce: _reduce,
//   foldMap: _foldMap,
//   reduceRight: _reduceRight,
//   traverse: _traverse,
//   sequence,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const TraversableWithIndex: TraversableWithIndex1<URI, number> = {
//   URI,
//   map: _map,
//   mapWithIndex: _mapWithIndex,
//   reduce: _reduce,
//   foldMap: _foldMap,
//   reduceRight: _reduceRight,
//   traverse: _traverse,
//   sequence,
//   reduceWithIndex: _reduceWithIndex,
//   foldMapWithIndex: _foldMapWithIndex,
//   reduceRightWithIndex: _reduceRightWithIndex,
//   traverseWithIndex: _traverseWithIndex,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Alt: Alt1<URI> = {
//   URI,
//   map: _map,
//   alt: _alt,
// };

// /**
//  * @category instances
//  * @since 2.7.0
//  */
// export const Comonad: coMonad<URI> = {
//   URI,
//   map: _map,
//   extend: _extend,
//   extract,
// };

// // -------------------------------------------------------------------------------------
// // do notation
// // -------------------------------------------------------------------------------------

// /**
//  * @since 2.9.0
//  */
// export const Do: NonEmptyArray<{}> =
//   /*#__PURE__*/
//   of(_.emptyRecord);

// /**
//  * @since 2.8.0
//  */
// export const bindTo =
//   /*#__PURE__*/
//   bindTo_(Functor);

// /**
//  * @since 2.8.0
//  */
// export const bind =
//   /*#__PURE__*/
//   bind_(Chain);

// // -------------------------------------------------------------------------------------
// // pipeable sequence S
// // -------------------------------------------------------------------------------------

// /**
//  * @since 2.8.0
//  */
// export const apS =
//   /*#__PURE__*/
//   apS_(Apply);

// // -------------------------------------------------------------------------------------
// // utils
// // -------------------------------------------------------------------------------------

// /**
//  * @since 2.0.0
//  */
// export const head: <A>(nea: NonEmptyArray<A>) => A = RNEA.head;

// /**
//  * @since 2.0.0
//  */
// export const tail = <A>(as: NonEmptyArray<A>): Array<A> => as.slice(1);

// /**
//  * @since 2.0.0
//  */
// export const last: <A>(nea: NonEmptyArray<A>) => A = RNEA.last;

// /**
//  * Get all but the last element of a non empty array, creating a new array.
//  *
//  * @example
//  * import { init } from 'fp-ts/NonEmptyArray'
//  *
//  * assert.deepStrictEqual(init([1, 2, 3]), [1, 2])
//  * assert.deepStrictEqual(init([1]), [])
//  *
//  * @since 2.2.0
//  */
// export const init = <A>(as: NonEmptyArray<A>): Array<A> => as.slice(0, -1);

// /**
//  * @since 2.0.0
//  */
// export const min: <A>(ord: Ord<A>) => (nea: NonEmptyArray<A>) => A = RNEA.min;

// /**
//  * @since 2.0.0
//  */
// export const max: <A>(ord: Ord<A>) => (nea: NonEmptyArray<A>) => A = RNEA.max;

// /**
//  * @since 2.10.0
//  */
// export const concatAll =
//   <A>(S: Semigroup<A>) =>
//   (as: NonEmptyArray<A>): A =>
//     as.reduce(S.concat);

// /**
//  * Break an `Array` into its first element and remaining elements.
//  *
//  * @category destructors
//  * @since 2.11.0
//  */
// export const matchLeft =
//   <A, B>(f: (head: A, tail: Array<A>) => B) =>
//   (as: NonEmptyArray<A>): B =>
//     f(head(as), tail(as));

// /**
//  * Break an `Array` into its initial elements and the last element.
//  *
//  * @category destructors
//  * @since 2.11.0
//  */
// export const matchRight =
//   <A, B>(f: (init: Array<A>, last: A) => B) =>
//   (as: NonEmptyArray<A>): B =>
//     f(init(as), last(as));

// /**
//  * Apply a function to the head, creating a new `NonEmptyArray`.
//  *
//  * @since 2.11.0
//  */
// export const modifyHead =
//   <A>(f: Endomorphism<A>) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<A> =>
//     [f(head(as)), ...tail(as)];

// /**
//  * Change the head, creating a new `NonEmptyArray`.
//  *
//  * @category combinators
//  * @since 2.11.0
//  */
// export const updateHead = <A>(
//   a: A
// ): ((as: NonEmptyArray<A>) => NonEmptyArray<A>) => modifyHead(() => a);

// /**
//  * Apply a function to the last element, creating a new `NonEmptyArray`.
//  *
//  * @since 2.11.0
//  */
// export const modifyLast =
//   <A>(f: Endomorphism<A>) =>
//   (as: NonEmptyArray<A>): NonEmptyArray<A> =>
//     pipe(init(as), append(f(last(as))));

// /**
//  * Change the last element, creating a new `NonEmptyArray`.
//  *
//  * @category combinators
//  * @since 2.11.0
//  */
// export const updateLast = <A>(
//   a: A
// ): ((as: NonEmptyArray<A>) => NonEmptyArray<A>) => modifyLast(() => a);

// export interface NonEmptyArrayK1 extends HKT1 {
//   readonly R: NonEmptyArray<this[0]>;
// }

// export const Pointed: pointed$.Pointed1$<NonEmptyArrayK1> = {
//   of: (x) => [x],
// };

// export const of = Pointed.of;
// export const Functor: functor$.Functor1$<NonEmptyArrayK1> = {
//   map: (fa, f) => fa.map(f) as NonEmptyArray<ReturnType<typeof f>>,
// };

// export const map =
//   <A, B>(f: (a: A) => B) =>
//   (fa: NonEmptyArray<A>): NonEmptyArray<B> =>
//     Functor.map(fa, f);

// export const mapWithIndex =
//   <A, B>(f: (x: A, i: Natural) => B) =>
//   (xs: NonEmptyArray<A>): NonEmptyArray<B> =>
//     xs.map((x, i) => f(x, i as Natural)) as NonEmptyArray<ReturnType<typeof f>>;

// export const ZipApply: apply$.Apply1$<NonEmptyArrayK1> = {
//   map: Functor.map,
//   ap: <A, B>(
//     fab: NonEmptyArray<(a: A) => B>,
//     fa: NonEmptyArray<A>
//   ): NonEmptyArray<B> => {
//     return Array(Math.min(fab.length, fa.length)).map((_, i) =>
//       fab[i]!(fa[i]!)
//     ) as NonEmptyArray<B>;
//   },
// };

// export const Monad: monad$.Monad1$<NonEmptyArrayK1> = {
//   of,
//   map: Functor.map,
//   ap: <A, B>(
//     fab: NonEmptyArray<(a: A) => B>,
//     fa: NonEmptyArray<A>
//   ): NonEmptyArray<B> =>
//     fab.flatMap((f) => fa.map((a) => f(a))) as NonEmptyArray<B>,
//   chain: <A, B>(
//     fa: NonEmptyArray<A>,
//     f: (a: A) => NonEmptyArray<B>
//   ): NonEmptyArray<B> => fa.flatMap(f) as NonEmptyArray<B>,
// };

// export const Eq = <A>(eqA: eq$.Eq$<A>): eq$.Eq$<NonEmptyArray<A>> => ({
//   equals: (xs, ys) => {
//     if (xs.length !== ys.length) {
//       return false;
//     }
//     for (let i = 0; i < xs.length; i++) {
//       if (!eqA.equals(xs[i]!, ys[i]!)) {
//         return false;
//       }
//     }
//     return true;
//   },
// });

// export const isNonEmptyArrayUnknown: review.Review<
//   unknown,
//   NonEmptyArray<unknown>
// > = (x) => {
//   if (Array.isArray(x) && x.length > 0) {
//     return option.some(x as NonEmptyArray<unknown>);
//   } else {
//     return option.none();
//   }
// };
