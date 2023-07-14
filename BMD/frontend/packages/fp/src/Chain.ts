import { HKT1, Kind1, apply$, Constructor } from ".";

export interface Chain1$<F extends HKT1> extends apply$.Apply1$<F> {
  chain<A, B>(f: (a: A) => Kind1<F, B>, fa: Kind1<F, A>): Kind1<F, B>;
}

export function ChainMixin<F extends HKT1>(
  chain: <A, B>(f: (a: A) => Kind1<F, B>, fa: Kind1<F, A>) => Kind1<F, B>
) {
  return <TBase extends Constructor<apply$.Apply1$<F>>>(Base: TBase) =>
    class extends Base implements Chain1$<F> {
      chain<A, B>(f: (a: A) => Kind1<F, B>, fa: Kind1<F, A>): Kind1<F, B> {
        return chain(f, fa);
      }
    };
}

// 面向对象式的Monad封装，需要配合一个函数
// of :: A -> MonadCompose<M, A>达到完整的Monad的FluentAPI式的接口
// 这么做是为了解决pipe长了的情况下，类型推断有时出错的问题

// 注意makePipe1可以针对不同Monad工作，因此可以构造出类似于针对option/array的pipe，简化连续的chain/map

export interface Fluent1<F extends HKT1, A> {
  readonly done: Kind1<F, A>;
  readonly then: <B>(f: (a: A) => Kind1<F, B>) => Fluent1<F, B>;
}

const build = <F extends HKT1, A>(
  $: Chain1$<F>,
  fa: Kind1<F, A>
): Fluent1<F, A> => ({
  done: fa,
  then: (f) => build($, $.chain(f, fa)),
});

export const makePipe1 =
  <M extends HKT1>($: Chain1$<M>) =>
  <A>(x: Kind1<M, A>): Fluent1<M, A> =>
    build($, x);
