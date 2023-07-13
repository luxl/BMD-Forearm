import { HKT1, apply$, pointed$ } from ".";

export interface Applicative1$<F extends HKT1>
  extends pointed$.Pointed1$<F>,
    apply$.Apply1$<F> {}
