import { eq$ } from "@chongming/fp";
import { smap } from ".";

export function joinArray<K, A, B, C>(
  eqK: eq$.Eq$<K>,
  as: readonly A[],
  keyA: (a: A) => K,
  bs: readonly B[],
  keyB: (b: B) => K,
  select: (a: A, b: B) => C
): readonly C[] {
  const r: C[] = [];
  for (let a of as) {
    for (let b of bs) {
      if (eqK.equals(keyA(a), keyB(b))) {
        r.push(select(a, b));
      }
    }
  }
  return r;
}

export function joinSMap<A, B, C>(
  as: smap.SMap<A>,
  bs: smap.SMap<B>,
  select: (a: A, b: B) => C
): smap.SMap<C> {
  const r = new Map<string, C>();
  for (let [k, va] of as) {
    const vb = bs.get(k);
    if (vb === undefined) {
      continue;
    }
    r.set(k, select(va, vb));
  }
  return r;
}
