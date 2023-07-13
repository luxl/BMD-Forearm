// 基础辅助类型、函数等，为了使用方便，本模块中的函数是直接export的

export type Fn<A, B> = (a: A) => B;
export type Fn2<A, B, C> = (a: A, b: B) => C;

/**
 * 恒等函数，返回输入本身
 */
export function id<A>(x: A): A {
  return x;
}

// invokeBy 更好的名字是 apply，取这个名字是为了区分Apply Functor的模块，引入的时候可以更方便
export const invokeBy =
  <A>(x: A) =>
  <B>(f: Fn<A, B>): B =>
    f(x);

export interface Lazy<A> {
  <I>(_: I): A;
  (): A;
}
export type Unit = {};
export const unit: Unit = {};

export const force = <A>(l: Lazy<A>): A => l();

export const mapTo =
  <A>(x: A): Lazy<A> =>
  () =>
    x;

export const mapToNull = mapTo<null>(null);
export const mapToTrue = mapTo<true>(true);
export const mapToFalse = mapTo<false>(false);
export const mapTo0 = mapTo<0>(0);
export const mapTo1 = mapTo<1>(1);
export const mapToUnit = mapTo<Unit>(unit);

export const tap =
  <A>(f: (x: A) => void) =>
  (x: A): A => {
    f(x);
    return x;
  };

export const fcompose =
  <A, B, C>(f: Fn<A, B>, g: Fn<B, C>): Fn<A, C> =>
  (a: A): C =>
    g(f(a));

/**
 * 柯里化的函数符合，从右到左顺序，即
 * ```
 * compose(g)(f) === x => f(g(x))
 * ```
 */
export function compose<B, C>(g: Fn<B, C>): <A>(f: Fn<A, B>) => Fn<A, C> {
  return (f) => (a) => g(f(a));
}

export const hole = <A>(): A => {
  throw Error("hole should not be called");
};

export const tuple2 = <A, B>(a: A, b: B): [A, B] => [a, b];
export const tuple3 = <A, B, C>(a: A, b: B, c: C): [A, B, C] => [a, b, c];

export const curry2 =
  <A, B, C>(f: (a: A, b: B) => C) =>
  (a: A) =>
  (b: B) =>
    f(a, b);

export const uncurry2 =
  <A, B, C>(f: (a: A) => (b: B) => C) =>
  (a: A, b: B) =>
    f(a)(b);

export const curry3 =
  <A, B, C, D>(f: (a: A, b: B, c: C) => D) =>
  (a: A) =>
  (b: B) =>
  (c: C) =>
    f(a, b, c);

export const uncurry3 =
  <A, B, C, D>(f: (a: A) => (b: B) => (c: C) => D) =>
  (a: A, b: B, c: C) =>
    f(a)(b)(c);

export const flip =
  <A, B, C>(f: (a: A) => (b: B) => C) =>
  (b: B) =>
  (a: A): C =>
    f(a)(b);

export const flipCurry =
  <A, B, C>(f: (a: A, b: B) => C) =>
  (b: B) =>
  (a: A) =>
    f(a, b);

// type sum via tagged union
export const TagKey = "_tag";
export type TagKey = typeof TagKey;

export type Endo<A> = (a: A) => A;
export type Predicate<A> = (a: A) => boolean;
export type Guard<A, B extends A> = (a: A) => a is B;
export type Nullable<A> = A | null | undefined;
export type UndefinedOr<A> = A | undefined;

export type Real = number & { readonly Real: void };
export type Integer = Real & { readonly Integer: void };
export type Positive = Real & { readonly Postive: void };
export type Natural = Integer &
  (Positive | 0) & {
    readonly Natural: void;
  };

export type Constructor<T = {}> = new (...args: any[]) => T;
export class EmptyBaseClass {}
