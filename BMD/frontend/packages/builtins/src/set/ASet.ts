import { traversable$ } from "@chongming/foldable";
import { eq$, HKT1 } from "@chongming/fp";
import { set$ } from ".";
import { array } from "..";

export type ASet<A> = readonly A[] & { readonly ASet: void };

function unsafeCoerce<A>(x: readonly A[]): ASet<A> {
  return x as ASet<A>;
}

export interface ASetK1 extends HKT1 {
  readonly R: ASet<this[0]>;
}

export function build<A>($: eq$.Eq$<A>): set$.Algebra1$<ASetK1, A> {
  const Traversable: traversable$.Traversable1$<ASetK1> = traversable$.coEta(
    array.Traversable,
    unsafeCoerce
  );
  const r: set$.Algebra1$<ASetK1, A> = {
    zero: unsafeCoerce(array.empty<A>()),
    singleton: (x) => unsafeCoerce(array.of(x)),
    join: (sa, sb) => {
      const r: A[] = [...sa];
      for (let b of sb) {
        if (array.exists($)(b)(r)) {
          continue;
        }
        r.push(b);
      }
      return unsafeCoerce(r);
    },
    meet: (sa, sb) => {
      const r: A[] = [];
      for (let a of sa) {
        if (array.exists($)(a)(sb)) {
          r.push(a);
        }
      }
      return unsafeCoerce(r);
    },
    difference: (sa, sb) => {
      const r: A[] = [];
      for (let a of sa) {
        if (!array.exists($)(a)(sb)) {
          r.push(a);
        }
      }
      return unsafeCoerce(r);
    },
    size: array.size,
    member: array.exists($),
    subset: (sa, sb) => {
      for (let a of sa) {
        if (!array.exists($)(a)(sb)) {
          return false;
        }
      }
      return true;
    },
    ...Traversable,
  };
  return r;
}
