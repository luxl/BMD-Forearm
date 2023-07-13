import { coPointed$, extend$, HKT1 } from ".";

export interface Comonad1$<W extends HKT1>
  extends extend$.Extend1$<W>,
    coPointed$.CoPointed1$<W> {}
