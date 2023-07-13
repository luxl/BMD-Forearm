import { HKT2, Kind2, category$, strong$ } from ".";

// TODO: 检查更精确的定义

export interface Arrow2$<P extends HKT2>
  extends strong$.Strong2$<P>,
    category$.Category2$<P> {
  readonly arr: <A, B>(f: (a: A) => B) => Kind2<P, A, B>;
}
