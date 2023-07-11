export interface Join$<A> {
  readonly join: (a: A, b: A) => A;
}
export interface Meet$<A> {
  readonly meet: (a: A, b: A) => A;
}
export interface Lattice$<A> extends Join$<A>, Meet$<A> {}
