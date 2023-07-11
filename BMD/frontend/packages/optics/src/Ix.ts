import { array, kmap, record, smap } from "@chongming/builtins";
import {
  eq$,
  Natural,
  option,
  Unit,
  pipe,
  either,
  flow,
  profunctor$,
  tuple2,
  unit,
  id,
} from "@chongming/fp";
import { affine, iso, lens, optic, prism } from ".";

export interface Ix$<I, S, A> {
  readonly ix: affine.Affine<[I, S], S, A, A>;
}

export const ixFn = <I, A>($: eq$.Eq$<I>): Ix$<I, (i: I) => A, A> => ({
  ix: lens.build(
    ([i, f]) => f(i),
    ([i, f], a) =>
      (j) =>
        $.equals(i, j) ? a : f(j)
  ),
});

export const ixOption = <A>(): Ix$<Unit, option.Option<A>, A> => ({
  ix: affine.build(
    ([_, a]) =>
      option.unbuild(a, {
        Some: (v) => either.right(v),
        None: () => either.left(a),
      }),
    ([_, oldOptionA], newA) =>
      option.unbuild(oldOptionA, {
        Some: () => option.some(newA),
        None: () => oldOptionA,
      })
  ),
});

export const affineOption = <A>(): affine.AffineC<option.Option<A>, A> => {
  const ixO = ixOption<A>().ix;
  const s: iso.Iso<
    option.Option<A>,
    option.Option<A>,
    [Unit, option.Option<A>],
    option.Option<A>
  > = iso.build((s) => tuple2(unit, s), id);
  return affine.pipe$(s).then(ixO).done;
};

// export const ixArray = <A>(): Ix$<Natural, readonly A[], A> => ({
//   ix: affine.build(
//     ([i, xs]) =>
//       pipe(xs)
//         .then(array.lookup(i))
//         .then((v) =>
//           option.unbuild<A, either.Either<readonly A[], A>>(v, {
//             Some: either.right,
//             None: () => either.left<readonly A[], A>(xs),
//           })
//         ).done,
//     ([i, xs], a) =>
//       pipe(xs)
//         .then(array.updateAt(i, a))
//         .then(option.getOrElse(() => xs)).done
//   ),
// });

// export const ixRecord = <A, K extends string = string>(): Ix$<
//   K,
//   record.ReadonlyRecord<K, A>,
//   A
// > => ({
//   ix: affine.build(
//     ([k, ra]) =>
//       pipe(ra)
//         .then(record.lookup(k))
//         .then((v) =>
//           option.unbuild<A, either.Either<record.ReadonlyRecord<K, A>, A>>(v, {
//             Some: either.right,
//             None: () => either.left<record.ReadonlyRecord<K, A>, A>(ra),
//           })
//         ).done,
//     ([k, xs], a) =>
//       pipe(xs)
//         .then(record.updateAt(k, a))
//         .then(option.getOrElse(() => xs)).done
//   ),
// });

export const ixSMap = <A>(): Ix$<string, smap.SMap<A>, A> => ({
  ix: affine.build(
    ([k, s]) => pipe(smap.lookup(s, k)).then(option.toEither(() => s)).done,
    ([k, s], a) =>
      pipe(s)
        .then(smap.update(k, a))
        .then(option.getOrElse(() => s)).done
  ),
});

export const ixKMap = <K extends kmap.Key, V>(): Ix$<
  K,
  kmap.KMap<K, V>,
  V
> => ({
  ix: affine.build(
    ([k, s]) => pipe(s.lookup(k)).then(option.toEither(() => s)).done,
    ([k, s], a) => {
      if (s.exists(k)) {
        return s.upsert(k, a);
      } else {
        return s;
      }
    }
  ),
});
