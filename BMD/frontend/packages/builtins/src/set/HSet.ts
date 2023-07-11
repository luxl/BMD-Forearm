// Map<string, *>
import { foldable$, traversable$ } from "@chongming/foldable";
import { eq$, functor$, HKT1, Natural } from "@chongming/fp";
import { aset, set$ } from ".";
import { smap } from "..";

// 使用 Map<string, ASet<A>> 近似的Set，为了满足自定义Eq的需求
// 需要配合 hash : A -> string 和 eqA : eq$.Eq$<A> 才能工作
// 要求满足：
//    对任意 a0 : A, a1: A, 若 hash a0 !== hash a1 ，则必然有 eqA.equals a0 a1 === false

export type HSet<A> = Readonly<Map<string, aset.ASet<A>>>;

export interface HSetK1 extends HKT1 {
  readonly R: HSet<this[0]>;
}

export function build<A>(
  eqA: eq$.Eq$<A>,
  hash: (x: A) => string
): set$.Algebra1$<HSetK1, A> {
  const zero: HSet<A> = new Map();
  const A$ = aset.build(eqA);
  const Functor: functor$.Functor1$<HSetK1> = {
    map: (f, s) => smap.Functor.map((a) => A$.map(f, a), s),
  };
  const Foldable: foldable$.Foldable1$<HSetK1> = foldable$.fromFoldL(
    (f, b, fa) => smap.Foldable.foldl((b_, s) => A$.foldl(f, b_, s), b, fa)
  );
  const Traversable: traversable$.Traversable1$<HSetK1> =
    traversable$.fromTraverse(Functor, Foldable, ($, f, ta) =>
      smap.Traversable.traverse($, (sa) => A$.traverse($, f, sa), ta)
    );

  return {
    zero,
    singleton: (x) => {
      const m = new Map(zero);
      m.set(hash(x), A$.singleton(x));
      return m;
    },
    join: (sa, sb) => {
      const r = new Map(sa);
      for (let [k, vb] of sb) {
        const va = r.get(k);
        if (va === undefined) {
          r.set(k, vb);
        } else {
          r.set(k, A$.join(va, vb));
        }
      }
      return r;
    },
    meet: (sa, sb) => {
      const r = new Map<string, aset.ASet<A>>();
      for (let [k, va] of sa) {
        const vb = sb.get(k);
        if (vb === undefined) {
          continue;
        } else {
          r.set(k, A$.meet(va, vb));
        }
      }
      return r;
    },
    difference: (sa, sb) => {
      const r = new Map<string, aset.ASet<A>>();
      for (let [k, va] of sa) {
        const vb = sb.get(k);
        if (vb === undefined) {
          r.set(k, va);
        } else {
          r.set(k, A$.difference(va, vb));
        }
      }
      return r;
    },
    size: (m) => {
      let r = 0;
      for (let [_, v] of m) {
        r += A$.size(v);
      }
      return r as Natural;
    },
    member: (x) => (s) => {
      const xs = s.get(hash(x));
      if (xs === undefined) {
        return false;
      }
      return A$.member(x)(xs);
    },
    subset: (sa, sb) => {
      for (let [k, va] of sa) {
        const vb = sb.get(k);
        if (vb === undefined) {
          return false;
        }
        if (!A$.subset(va, vb)) {
          return false;
        }
      }
      return true;
    },
    ...Traversable,
  };
}
