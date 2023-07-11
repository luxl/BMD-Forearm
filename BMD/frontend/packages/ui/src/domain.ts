import { PropsWithChildren } from "react";
import { createElement } from "react";
import { FC } from "react";

export function makeDomainBuilder<Domain, Action>() {
  return {
    withComponent<State>(makeComponent: () => FC<State>) {
      const Component = makeComponent();
      return {
        withInput<Input>(state: (input: Input, action: Action) => State) {
          return {
            build(
              domain: (
                render: (
                  action: Action,
                  key?: React.Key,
                  children?: PropsWithChildren<Action>["children"]
                ) => JSX.Element,
                input: Input
              ) => Domain
            ) {
              return (input: Input): Domain =>
                domain((action, key, children) => {
                  return createElement(
                    Component as FC,
                    {
                      ...state(input, action),
                      key,
                    },
                    children
                  );
                }, input);
            },
          };
        },
      };
    },
  };
}
