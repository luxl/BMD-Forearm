import {
  HKT2,
  profunctor$,
  semigroupoid$,
  category$,
  arrow$,
  strong$,
  choice$,
  Fn,
  id,
  either,
} from ".";

export interface FnK2 extends HKT2 {
  readonly R: Fn<this[0], this[1]>;
}
export const Profunctor: profunctor$.Profunctor2$<FnK2> = {
  dimap: (pab, f, g) => (x) => g(pab(f(x))),
};

export const Semigroupoid: semigroupoid$.Semigroupoid2$<FnK2> = {
  compose: (f, g) => (x) => g(f(x)),
};

export const Category: category$.Category2$<FnK2> = {
  ...Semigroupoid,
  id: () => id,
};

export const Strong: strong$.Strong2$<FnK2> = {
  ...Profunctor,
  first:
    (pab) =>
    ([a, c]) =>
      [pab(a), c],
  second:
    (pbc) =>
    ([a, b]) =>
      [a, pbc(b)],
};

export const Choice: choice$.Choice2$<FnK2> = {
  dimap: Profunctor.dimap,
  left: either.mapLeft,
  right: either.map,
};

export const Arrow: arrow$.Arrow2$<FnK2> = {
  ...Strong,
  ...Category,
  ...Profunctor,
  arr: id,
};

// export const flow = makeFlow2<ReaderK2>({
//   compose: (f, g) => (a) => g(f(a)),
// });
// 理想情况下，应该类似于ChainFlent1的做法，
// 应该可以利用makeFlow2对所有Semigroupoid构造flow，
// 但是一直没有搞定TypeScript的类型推断问题，
// 因此退而求其次，针对每种Semigroupoid, 需要手动标注一次
// 实际构造仍然可以使用makeFlow2

export interface ReaderFluent<A, B> extends semigroupoid$.Fluent2<FnK2, A, B> {
  readonly done: (a: A) => B;
  readonly then: <C>(f: (b: B) => C) => ReaderFluent<A, C>;
}
// 上述写法done和then的标注是冗余的，
// 目的是为了迫使进行类型检查

export const flow = <A, B>(f: (a: A) => B): ReaderFluent<A, B> =>
  semigroupoid$.makeFlow2<FnK2>({
    compose: (f, g) => (a) => g(f(a)),
  })(f);
