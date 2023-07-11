import { functor$, HKT1, mapTo, option, pipe } from "@chongming/fp";
import { FC, PropsWithChildren } from "react";
import { css, cx } from "@emotion/css";
import { createElement } from "react";

export interface Algebra<T> {
  primary(): Algebra<T>;
  squareSized(size: string): Algebra<T>;
  center(): Algebra<T>;
  build(): T;
}

interface AlgebraK1 extends HKT1 {
  readonly R: Algebra<this[0]>;
}

const Functor: functor$.Functor1$<AlgebraK1> = {
  map(f, $) {
    return {
      primary: () => Functor.map(f, $.primary()),
      squareSized: (size) => Functor.map(f, $.squareSized(size)),
      center: () => Functor.map(f, $.center()),
      build: () => f($.build()),
    };
  },
};

interface ButtonModel {
  readonly isPrimary: boolean;
  readonly isCenter: boolean;
  readonly squareSize: option.Option<string>;
}

function makeButtonModel$(prop: ButtonModel): Algebra<ButtonModel> {
  const { isPrimary, squareSize, isCenter } = prop;
  return {
    primary: () => makeButtonModel$({ isPrimary: true, squareSize, isCenter }),
    squareSized: (size) =>
      makeButtonModel$({ isPrimary, squareSize: option.some(size), isCenter }),
    center: () => makeButtonModel$({ isPrimary, squareSize, isCenter: true }),
    build: mapTo(prop),
  };
}

const ButtonModel$: Algebra<ButtonModel> = makeButtonModel$({
  isPrimary: false,
  squareSize: option.none(),
  isCenter: false,
});

const ClassName$: Algebra<string> = Functor.map(
  ({ isPrimary, squareSize, isCenter }) => {
    return pipe(squareSize)
      .then(
        option.map(
          (sz) => css`
            width: ${sz};
            
            height: ${sz};
          `
        )
      )
      .then(option.getOrElse(() => ""))
      .then((c) => cx(c, { primary: isPrimary }))
      .then((c) =>
        isCenter
          ? cx(
              c,
              css`
                display: flex;
                align-items: center;
                justify-content: center;
              `
            )
          : c
      ).done;
  },
  ButtonModel$
);

type OptionStateButtonProps<A> = PropsWithChildren<{
  className?: string;
  state: option.Option<A>;
  onClick: (a: A) => void;
}>;

export function OptionStateButtonBuilder<A>() {
  return Functor.map(
    (bc) =>
      ({ className, state, onClick, children }: OptionStateButtonProps<A>) => {
        return (
          <button
            className={cx(className, bc)}
            disabled={option.isNone(state)}
            onClick={(e) => {
              e.preventDefault();
              const eff = pipe(state)
                .then(
                  option.map((a) => () => {
                    onClick(a);
                  })
                )
                .then(option.getOrElse(() => () => {})).done;
              eff();
            }}
          >
            {children}
          </button>
        );
      },
    ClassName$
  );
}

export const ButtonBuilder: Algebra<
  FC<{
    className?: string;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
  }>
> = Functor.map(
  (cn) =>
    ({ className, onClick, children, disabled }) => {
      return (
        <button
          disabled={disabled}
          className={cx(cn, className)}
          onClick={onClick}
        >
          {children}
        </button>
      );
    },
  ClassName$
);
