import { HKT1, Kind1, Natural, option, pipe, tuple2 } from "@chongming/fp";

export interface Unfoldable1$<F extends HKT1> {
  unfold<B, A>(b: B, g: (b: B) => option.Option<[A, B]>): Kind1<F, A>;
  empty<A>(): Kind1<F, A>;
  singleton<A>(value: A): Kind1<F, A>;
  replicate<A>(size: Natural, value: A): Kind1<F, A>;
  fromOption<A>(value: option.Option<A>): Kind1<F, A>;
  range(start: Natural, step: Natural, end: Natural): Kind1<F, Natural>;
  count(size: Natural): Kind1<F, Natural>;
}

export function fromUnfold<F extends HKT1>(
  unfold: Unfoldable1$<F>["unfold"]
): Unfoldable1$<F> {
  const empty: Unfoldable1$<F>["empty"] = () => unfold(0, () => option.none());
  const singleton: Unfoldable1$<F>["singleton"] = (value) =>
    unfold(true, (b) => {
      if (b) {
        return option.some(tuple2(value, false));
      } else {
        return option.none();
      }
    });
  const replicate: Unfoldable1$<F>["replicate"] = (size, value) => {
    return unfold(0 as Natural, (b) => {
      if (b < size) {
        return option.some(tuple2(value, (b + 1) as Natural));
      } else {
        return option.none();
      }
    });
  };
  const fromOption: Unfoldable1$<F>["fromOption"] = (value) => {
    return unfold(
      value,
      (v) =>
        pipe(v).then(option.map((a) => tuple2(a, option.none<typeof a>()))).done
    );
  };

  const range: Unfoldable1$<F>["range"] = (start, step, end) => {
    return unfold(start, (v) => {
      if (v === end) {
        return option.none();
      } else {
        return option.some(tuple2(v, (v + step) as Natural));
      }
    });
  };

  const count: Unfoldable1$<F>["count"] = (size) =>
    range(0 as Natural, 1 as Natural, size);

  return {
    unfold,
    empty,
    singleton,
    replicate,
    fromOption,
    range,
    count,
  };
}
