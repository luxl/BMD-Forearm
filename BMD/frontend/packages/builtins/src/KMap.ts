// Map<string, *>
import { foldable$, traversable$ } from "@chongming/foldable";
import {
  apply$,
  curry2,
  functor$,
  HKT1,
  Natural,
  NaturalTransformation11,
  option,
  ord$,
  pipe,
  pointed$,
  Predicate,
  zero$,
} from "@chongming/fp";
import { array, smap } from ".";

export type Key = string | number | symbol;

export class KMap<K extends Key, V> {
  constructor(private readonly data: ReadonlyMap<K, V>) {}
  static empty<K extends Key, V>(): KMap<K, V> {
    return new KMap(new Map<K, V>());
  }
  static singleton<K extends Key, V>(key: K, value: V): KMap<K, V> {
    const m = new Map<K, V>();
    m.set(key, value);
    return new KMap(m);
  }
  static fromArray<K extends Key, V>(kvs: readonly [K, V][]): KMap<K, V> {
    return new KMap(new Map(kvs));
  }
  size(): Natural {
    return this.data.size as Natural;
  }
  isEmpty(): boolean {
    return this.size() === 0;
  }
  exists(key: K): boolean {
    return this.data.get(key) !== undefined;
  }
  lookup(key: K): option.Option<V> {
    const value = this.data.get(key);
    if (value === undefined) {
      return option.none();
    } else {
      return option.some(value);
    }
  }
  upsert(key: K, value: V): KMap<K, V> {
    const r = new Map<K, V>(this.data);
    r.set(key, value);
    return new KMap(r);
  }
  remove(key: K): KMap<K, V> {
    if (this.exists(key)) {
      const r = new Map<K, V>(this.data);
      r.delete(key);
      return new KMap(r);
    } else {
      return this;
    }
  }
  merge(next: KMap<K, V>): KMap<K, V> {
    return new KMap(new Map([...this.data, ...next.data]));
  }
  items(): readonly [K, V][] {
    return [...this.data];
  }
  keys(): readonly K[] {
    return [...this.data.keys()];
  }
  values(): readonly V[] {
    return [...this.data].map(([_, v]) => v);
  }
  filterWithKey(f: (v: V, k: K) => boolean): KMap<K, V> {
    const r = new Map<K, V>();
    for (let [k, v] of this.data) {
      if (f(v, k)) {
        r.set(k, v);
      }
    }
    return new KMap(r);
  }
  mapWithKey<R>(f: (v: V, k: K) => R): KMap<K, R> {
    const r = new Map<K, R>();
    for (let [k, v] of this.data) {
      r.set(k, f(v, k));
    }
    return new KMap(r);
  }
  map<R>(f: (v: V) => R): KMap<K, R> {
    return this.mapWithKey((v) => f(v));
  }
}

export interface SMapK1<K extends Key> extends HKT1 {
  readonly R: KMap<K, this[0]>;
}

export function Zero<K extends Key, V>(): zero$.Zero$<KMap<K, V>> {
  return {
    zero: KMap.empty<K, V>(),
  };
}

// export function Functor<K extends Key>(): functor$.Functor1$<SMapK1<K>> {
//   return {
//     map: <A, B>(f: (a: A) => B, m: KMap<K, A>) => {
//       return m.map(f);
//     },
//   };
// }

// export const values: NaturalTransformation11<SMapK1, array.ReadonlyArrayK1> = (
//   m
// ) => pipe([...m]).then(array.map(([_, a]) => a)).done;

// export const keys = <A>(m: KMap<A>): readonly string[] => [...m.keys()];

// export const items = <A>(m: KMap<A>): readonly [string, A][] => [...m];

// export const fromArray = <A>(kvs: readonly [string, A][]): KMap<A> => {
//   return new Map(kvs);
// };

// export const Foldable = foldable$.coEta(array.Foldable, values);
// export const Traversable = traversable$.coEta(array.Traversable, values);

// export const lookup = <A>(m: KMap<A>, k: string): option.Option<A> => {
//   return option.fromNullable(m.get(k));
// };

// export const filterWithKey =
//   <A>(f: (v: A, k: string) => boolean) =>
//   (m: KMap<A>): KMap<A> => {
//     const r = new Map<string, A>();
//     for (let [k, v] of m) {
//       if (f(v, k)) {
//         r.set(k, v);
//       }
//     }
//     return r;
//   };

// export const mapWithKey =
//   <A, B>(f: (v: A, k: string) => B) =>
//   (m: KMap<A>): KMap<B> => {
//     const r = new Map<string, B>();
//     for (let [k, v] of m) {
//       r.set(k, f(v, k));
//     }
//     return r;
//   };

// /**
//  * 类似对象的 { ...original, ...updated }，但是针对Map作用
//  */
// export function merge<A>(original: KMap<A>, updated: KMap<A>): KMap<A> {
//   return new Map([...original, ...updated]);
// }
