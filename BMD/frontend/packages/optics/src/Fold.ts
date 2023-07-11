import { choice$, option, strong$ } from "@chongming/fp";
import { optic, affine } from ".";
import { forget } from "./internal";

export type Fold<R, S, T, A, B> = optic.Optic<forget.ForgetK2<R>, S, T, A, B>;

export type FoldC<R, S, A> = optic.Optic<forget.ForgetK2<R>, S, S, A, A>;

export function getOption<S, T, A, B>(
  l: affine.Affine<S, T, A, B>
): (s: S) => option.Option<A> {
  // type Forget a b c  = b -> a
  // type Fold r s t a b = Optic (Forget r) s t a b
  //                     = Forget r a b -> Forget r s t
  //                     = (a -> r) -> (s -> r)
  // let r = Option a   => (a -> Option a) -> (s -> Option a)
  const $: strong$.Strong2$<forget.ForgetK2<option.Option<A>>> &
    choice$.Choice2$<forget.ForgetK2<option.Option<A>>> = {
    ...forget.Strong(),
    ...forget.Choice(option.Monoid()),
  };
  const f: Fold<option.Option<A>, S, T, A, B> = l($);
  return f(option.some);
}
