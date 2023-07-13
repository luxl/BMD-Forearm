import { Lazy, mapTo, mapToUnit, unit, Unit } from "./core";

export interface Effect<A> {
  (_: Unit): A;
  (): A;
}

export const noop: Effect<Unit> = mapToUnit;
