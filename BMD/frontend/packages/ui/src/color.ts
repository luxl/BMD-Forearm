import { force } from "@chongming/fp";
import chroma from "chroma-js";

export const mix = (a: string, b: string, opacity: number) =>
  chroma.scale([a, b])(opacity).hex();

export const White = "white";
export const Black = "black";

export interface VariantColors {
  upper2: string;
  upper1: string;
  normal: string;
  lower1: string;
  lower2: string;
}

export function variantColors(normal: string): VariantColors {
  return {
    upper2: mix(normal, White, 0.6),
    upper1: mix(normal, White, 0.3),
    normal,
    lower1: mix(normal, Black, 0.3),
    lower2: mix(normal, Black, 0.6),
  };
}

export interface LevelColors {
  (l: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8): string;
}

export function levelColors(
  base: string,
  target: string,
  step: number
): LevelColors {
  return (n) => mix(base, target, n * step);
}

export const background = levelColors("hsl(0, 0%, 7%)", White, 0.04);
export const foreground = variantColors("hsla(0, 0%, 100%, 0.72)");
