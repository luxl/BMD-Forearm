export const isInRange = (start: number, end: number) => (n: number) => {
  const [min, max] = start > end ? [end, start] : [start, end];
  return n >= min && n <= max;
};

export function in2PI(radians: number) {
  const m = -Math.floor(radians / (Math.PI * 2));
  return radians + m * Math.PI * 2;
}

export function updateClassMaker<T extends { constructor: Function }>(
  cons: (x: T) => T,
  source: T,
  update: Partial<T>
) {
  return cons({ ...source, ...update });
}

export function updateClass<T extends { constructor: Function }>(
  cons: (x: T) => T
) {
  return (source: T, update: Partial<T>) =>
    updateClassMaker(cons, source, update);
}
