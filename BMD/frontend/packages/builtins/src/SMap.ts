// Map<string, *>
import { foldable$, traversable$ } from "@chongming/foldable";
import {
  apply$,
  curry2,
  functor$,
  HKT1,
  NaturalTransformation11,
  option,
  ord$,
  pipe,
  Predicate,
} from "@chongming/fp";
import { array, smap } from ".";

export type SMap<V> = Readonly<Map<string, V>>;

export interface SMapK1 extends HKT1 {
  readonly R: Readonly<Map<string, this[0]>>;
}

export const empty = <A>(): SMap<A> => new Map<string, A>();

export const singleton = <K, A>(k: K, v: A): Map<K, A> => {
  const m = new Map<K, A>();
  m.set(k, v);
  return m;
};

export const size = <A>(m: SMap<A>) => m.size;
export const isEmpty = <A>(m: SMap<A>) => m.size === 0;

export const exists =
  <A>(k: string) =>
  (m: SMap<A>): boolean =>
    m.get(k) === undefined;

export const insert =
  <A>(key: string, x: A) =>
  (sm: SMap<A>): option.Option<SMap<A>> => {
    if (sm.get(key) === undefined) {
      const r = new Map<string, A>(sm);
      r.set(key, x);
      return option.some(r);
    } else {
      return option.none();
    }
  };

export const remove =
  <A>(key: string) =>
  (sm: SMap<A>): option.Option<SMap<A>> => {
    if (sm.get(key) === undefined) {
      return option.none();
    } else {
      const r = new Map<string, A>(sm);
      r.delete(key);
      return option.some(r);
    }
  };

export const update =
  <A>(key: string, x: A) =>
  (sm: SMap<A>): option.Option<SMap<A>> => {
    if (sm.get(key) === undefined) {
      return option.none();
    } else {
      const r = new Map<string, A>(sm);
      r.set(key, x);
      return option.some(r);
    }
  };

export const concat =
  <A>(snd: SMap<A>) =>
  (fst: SMap<A>): SMap<A> => {
    return new Map([...fst, ...snd]);
  };

export const Functor: functor$.Functor1$<SMapK1> = {
  map: <A, B>(f: (a: A) => B, m: SMap<A>) => {
    const r = new Map<string, B>();
    for (let [k, v] of m) {
      r.set(k, f(v));
    }
    return r;
  },
};

export const map = curry2(Functor.map);

export const values: NaturalTransformation11<SMapK1, array.ReadonlyArrayK1> = (
  m
) => pipe([...m]).then(array.map(([_, a]) => a)).done;

export const keys = <A>(m: SMap<A>): readonly string[] => [...m.keys()];

export const items = <A>(m: SMap<A>): readonly [string, A][] => [...m];

export const fromArray = <A>(kvs: readonly [string, A][]): SMap<A> => {
  return new Map(kvs);
};

export const Foldable = foldable$.coEta(array.Foldable, values);
export const Traversable = traversable$.coEta(array.Traversable, values);

export const lookup = <A>(m: SMap<A>, k: string): option.Option<A> => {
  return option.fromNullable(m.get(k));
};

export const filterWithKey =
  <A>(f: (v: A, k: string) => boolean) =>
  (m: SMap<A>): SMap<A> => {
    const r = new Map<string, A>();
    for (let [k, v] of m) {
      if (f(v, k)) {
        r.set(k, v);
      }
    }
    return r;
  };

export const mapWithKey =
  <A, B>(f: (v: A, k: string) => B) =>
  (m: SMap<A>): SMap<B> => {
    const r = new Map<string, B>();
    for (let [k, v] of m) {
      r.set(k, f(v, k));
    }
    return r;
  };

/**
 * 类似对象的 { ...original, ...updated }，但是针对Map作用
 */
export function merge<A>(original: SMap<A>, updated: SMap<A>): SMap<A> {
  return new Map([...original, ...updated]);
}
