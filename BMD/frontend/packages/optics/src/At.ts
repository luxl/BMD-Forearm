import {
  eq$,
  Natural,
  option,
  Unit,
  pipe,
  either,
  id,
  mapTo,
} from "@chongming/fp";
import { array, kmap, record, smap } from "@chongming/builtins";
import { affine, lens, prism, ix } from ".";

export interface At$<I, S, A> extends ix.Ix$<I, S, A> {
  readonly at: lens.Lens<[I, S], S, option.Option<A>, option.Option<A>>;
}

// export const atOption = <A>(): At$<Unit, option.Option<A>, A> => ({
//   ix: ix.ixOption<A>().ix,
//   at: lens.build(
//     ([_, a]) => a,
//     (_, b) => b
//   ),
// });

// export const atRecord = <A, K extends string = string>(): At$<
//   K,
//   record.ReadonlyRecord<K, A>,
//   A
// > => ({
//   ix: ix.ixRecord<A>().ix,
//   at: lens.build(
//     ([k, s]) => record.lookup(k)(s),
//     ([k, sa], b) =>
//       option.unbuild(b, {
//         Some: (v) => record.upsertAt(k, v)(sa),
//         None: () => record.deleteAt(k)(sa),
//       })
//   ),
// });

export const atSMap = <A>(): At$<string, smap.SMap<A>, A> => ({
  ix: ix.ixSMap<A>().ix,
  at: lens.build(
    ([k, s]) => {
      return smap.lookup(s, k);
    },
    ([k, s], b) => {
      return option.unbuild(b, {
        Some: (a) => {
          const m = new Map(s);
          m.set(k, a);
          return m;
        },
        None: () => {
          const m = new Map(s);
          m.delete(k);
          return m;
        },
      });
    }
  ),
});

export const atKMap = <K extends kmap.Key, V>(): At$<
  K,
  kmap.KMap<K, V>,
  V
> => ({
  ix: ix.ixKMap<K, V>().ix,
  at: lens.build(
    ([k, s]) => {
      return s.lookup(k);
    },
    ([k, s], b) => {
      return pipe(b)
        .then(option.map((v) => s.upsert(k, v)))
        .then(option.getOrElse(() => s.remove(k))).done;
    }
  ),
});
