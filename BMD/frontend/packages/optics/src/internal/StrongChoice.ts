import { choice$, HKT2, strong$ } from "@chongming/fp";

export interface StrongChoice2$<P extends HKT2>
  extends strong$.Strong2$<P>,
    choice$.Choice2$<P> {}
