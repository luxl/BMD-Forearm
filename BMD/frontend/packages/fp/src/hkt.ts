import { Nullable, Predicate, UndefinedOr } from "./core";

export interface HKT1 {
  readonly K: "* -> *";
  readonly 0: unknown;
  readonly R: unknown;
}
export type Kind1<F extends HKT1, A> = (F & { readonly 0: A })["R"];

export interface HKT2 {
  readonly K: "* -> * -> *";
  readonly 0: unknown;
  readonly 1: unknown;
  readonly R: unknown;
}
export type Kind2<F extends HKT2, A, B> = (F & {
  readonly 0: A;
  readonly 1: B;
})["R"];

export interface HKT3 {
  readonly K: "* -> * -> * -> *";
  readonly 0: unknown;
  readonly 1: unknown;
  readonly 2: unknown;
  readonly R: unknown;
}
export type Kind3<F extends HKT3, A, B, C> = (F & {
  readonly 0: A;
  readonly 1: B;
  readonly 2: C;
})["R"];

export interface HKT4 {
  readonly K: "* -> * -> * -> * -> *";
  readonly 0: unknown;
  readonly 1: unknown;
  readonly 2: unknown;
  readonly 3: unknown;
  readonly R: unknown;
}
export type Kind4<F extends HKT4, A, B, C, D> = (F & {
  readonly 0: A;
  readonly 1: B;
  readonly 2: C;
  readonly 3: D;
})["R"];

export interface HKT5 {
  readonly A: "* -> * -> * -> * -> * -> *";
  readonly 0: unknown;
  readonly 1: unknown;
  readonly 2: unknown;
  readonly 3: unknown;
  readonly 4: unknown;
  readonly R: unknown;
}
export type Kind5<F extends HKT5, A, B, C, D, E> = (F & {
  readonly 0: A;
  readonly 1: B;
  readonly 2: C;
  readonly 3: D;
  readonly 4: E;
})["R"];

export interface Partial2K1<F extends HKT2, A> extends HKT1 {
  readonly R: Kind2<F, A, this[0]>;
}
export interface Partial2K2<F extends HKT2, A> extends HKT1 {
  readonly R: Kind2<F, this[0], A>;
}
export interface Partial3K2<F extends HKT3, A> extends HKT2 {
  readonly R: Kind3<F, A, this[0], this[1]>;
}
export interface Partial4K3<F extends HKT4, A> extends HKT3 {
  readonly R: Kind4<F, A, this[0], this[1], this[2]>;
}
export interface Partial5K4<F extends HKT5, A> extends HKT4 {
  readonly R: Kind5<F, A, this[0], this[1], this[2], this[3]>;
}

export interface Ignore1K2<F extends HKT1> extends HKT2 {
  readonly R: Kind1<F, this[1]>;
}
export interface Ignore2K3<F extends HKT2> extends HKT3 {
  readonly R: Kind2<F, this[1], this[2]>;
}
export interface Ignore3K4<F extends HKT3> extends HKT4 {
  readonly R: Kind3<F, this[1], this[2], this[3]>;
}

export interface AsK1<A> extends HKT1 {
  readonly R: A;
}

export interface AsK2<A> extends HKT2 {
  readonly R: A;
}

export interface AsK3<A> extends HKT3 {
  readonly R: A;
}

export interface Flip2K2<F extends HKT2> extends HKT2 {
  readonly R: Kind2<F, this[1], this[0]>;
}

export interface FnSourceK1<A> extends HKT1 {
  readonly R: (a: A) => this[0];
}
export interface FnTargetK1<A> extends HKT1 {
  readonly R: (x: this[0]) => A;
}

export interface NullableK1 extends HKT1 {
  readonly R: Nullable<this[0]>;
}
export interface UndefinedOrK1 extends HKT1 {
  readonly R: UndefinedOr<this[0]>;
}

// 自然变换应满足如下性质
// forall t.
//    t:  NatrualTransformation11$<F, G>
//    F$: Functor<F>
//    G$: Functor<G>
//    f : X -> Y.
//    fx : Kind1<F, X>
// =>
//    t(fx) : Kind1<G, X>
//    G$.map(t(fx), f) : Kind1<G, Y>
//    F$.map(fx, f): Kind1<F, Y>
//    t(F$.map(fx, f)) : Kind1<G, Y>
// => G$.map(t.eta(fx), f) = t(F$.map(fx, f))
export type NaturalTransformation11<F extends HKT1, G extends HKT1> = <A>(
  fa: Kind1<F, A>
) => Kind1<G, A>;

export interface Product11K1<F extends HKT1, G extends HKT1> extends HKT1 {
  readonly R: [Kind1<F, this[0]>, Kind1<G, this[0]>];
}

export interface Product22K2<F extends HKT2, G extends HKT2> extends HKT2 {
  readonly R: [Kind2<F, this[0], this[1]>, Kind2<G, this[0], this[1]>];
}

export interface Product33K3<F extends HKT3, G extends HKT3> extends HKT3 {
  readonly R: [
    Kind3<F, this[0], this[1], this[2]>,
    Kind3<G, this[0], this[1], this[2]>
  ];
}
