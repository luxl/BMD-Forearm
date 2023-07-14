# fp : PiTech FP lib

## 动机

参考[Encoding HKTs In TypeScript (Once Again)](https://www.matechs.com/blog/encoding-hkts-in-typescript-once-again)的通过[Polymorphic
`this`
types](https://www.typescriptlang.org/docs/handbook/advanced-types.html#polymorphic-this-types)实现的 Light weight HKT,
解决 fp-ts 中各种 Functor1, Functor2 和重载函数来的问题。

最终实现的对于泛型类型的抽象如下

```typescript
type T<A, B> = ATypeUsesAB;
interface TK2 extends HKT2 {
  readonly R: T<this[0], this[1]>;
}
```

上述两个类型通过如下联系起来

```typescript
type T_<A, B> = Kind2<TK2, A, B>; // 和 T<A, B> 等价
```

也即通过`Kind*`可以实现两种表达的转换，
可以认为类型名字结尾是`K*`的类型是对泛型的抽象，
`Kind*`是 Apply。

## 命名风格

```typescript
interface T1200K3<F extends HKT1, G extends HKT2, A, B> extends HKT3 {
  readonly R: Kind1<F, Kind2<G, A, B>>;
}
```

类型的名字包含三个部分，类型本体名字，参数类型的 arity，返回类型的 arity，参数类型和返回类型间用`K`分隔
例如上述`T`，有四个参数，其中前两个是高阶类型，所以分别记为 1 和 2,A、B 是具体类型，记为 0。返回 HKT3，所以结尾是 K3。
为了方便起见，约定 K0 和参数中结尾连续的 0 可以省略。
即`T1200K3`和`T12K3`等价，`T123K0`和`T123`等价。

类型结尾如果带有`$`代表是 type classes/algebra/contrains/semantic。
类型结尾如果带有`U`代表是 tagged union 的模型 interface

## 抽象风格

对于带有 constraint 的 type class instance, 例如
forall a. Reader a 是一个 Functor，fp-ts 的做法是区分 polymophic 和 contraint 的 functor，
fp 为了一致性，选择使用`<a>(): Functor<Partial2K1<ReaderK2, A>> => ...`这样的编码，
这样可以一致地处理类似`getFunctor/getOrder`等的情况。
