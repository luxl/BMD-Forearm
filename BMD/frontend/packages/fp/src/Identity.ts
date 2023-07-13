import {
  HKT1,
  applicative$,
  apply$,
  chain$,
  functor$,
  monad$,
  pointed$,
} from ".";

export type Identity<A> = A;

export interface IdentityK1 extends HKT1 {
  readonly R: Identity<this[0]>;
}

export const Pointed: pointed$.Pointed1$<IdentityK1> = {
  of: (x) => x,
};

export const Functor: functor$.Functor1$<IdentityK1> = {
  map: (f, fa) => f(fa),
};

// export const Apply: Apply1$<IdentityK1> = (() =>
// fromAp(Functor, (fab, fa) => fab(fa)))();
export const Apply: apply$.Apply1$<IdentityK1> = {
  map: Functor.map,
  ap: (fab, fa) => fab(fa),
  lift2: (f, fa, fb) => f(fa, fb),
};

export const Applicative: applicative$.Applicative1$<IdentityK1> = {
  of: Pointed.of,
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
};

export const Chain: chain$.Chain1$<IdentityK1> = {
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: (f, fa) => f(fa),
};

export const Monad: monad$.Monad1$<IdentityK1> = {
  of: Pointed.of,
  map: Functor.map,
  ap: Apply.ap,
  lift2: Apply.lift2,
  chain: Chain.chain,
};

export const pipe = chain$.makePipe1<IdentityK1>(Monad);
