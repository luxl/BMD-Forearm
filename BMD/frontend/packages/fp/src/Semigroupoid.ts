import { HKT2, Kind2 } from ".";

export interface Semigroupoid2$<F extends HKT2> {
  readonly compose: <A, B, C>(
    f: Kind2<F, A, B>,
    g: Kind2<F, B, C>
  ) => Kind2<F, A, C>;
}

// 面向对象式的Semigroupoid封装
// 这么做是为了解决flow长了的情况下，类型推断有时出错的问题
export interface Fluent2<F extends HKT2, A, B> {
  readonly done: Kind2<F, A, B>;
  readonly then: <C>(f: Kind2<F, B, C>) => Fluent2<F, A, C>;
}

const build = <F extends HKT2, A, B>(
  $: Semigroupoid2$<F>,
  fab: Kind2<F, A, B>
): Fluent2<F, A, B> => ({
  done: fab,
  then: (fbc) => build($, $.compose(fab, fbc)),
});

export const makeFlow2 =
  <F extends HKT2>($: Semigroupoid2$<F>) =>
  <A, B>(x: Kind2<F, A, B>): Fluent2<F, A, B> =>
    build($, x);
