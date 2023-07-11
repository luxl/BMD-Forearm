import { lens } from "@chongming/optics";
import { S$, schema$ } from "@chongming/schemable";

export interface Interval1 {
  readonly source: number;
  readonly target: number;
  readonly radius: number;
  readonly size: number;
  readonly center: number;
}

export function fromCenterRadius({
  center,
  radius,
}: {
  center: number;
  radius: number;
}): Interval1 {
  return {
    source: center - radius,
    target: center + radius,
    radius,
    center,
    size: 2.0 * radius,
  };
}

export function fromCenterSize({
  center,
  size,
}: {
  center: number;
  size: number;
}): Interval1 {
  return fromCenterRadius({ center, radius: size / 2.0 });
}

export function fromSourceTarget({
  source,
  target,
}: {
  source: number;
  target: number;
}): Interval1 {
  return {
    source,
    target,
    radius: (target - source) / 2.0,
    center: (source + target) / 2.0,
    size: target - source,
  };
}

export const source: lens.LensC<Interval1, number> = lens.build(
  ({ source }) => source,
  ({ target }, source) => fromSourceTarget({ source, target })
);

export const target: lens.LensC<Interval1, number> = lens.build(
  ({ target }) => target,
  ({ source }, target) => fromSourceTarget({ source, target })
);
