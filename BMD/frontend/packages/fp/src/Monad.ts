import { applicative$, chain$, HKT1, Kind1 } from ".";

export interface Monad1$<F extends HKT1>
  extends applicative$.Applicative1$<F>,
    chain$.Chain1$<F> {}
