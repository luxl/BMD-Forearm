import { ProComponent } from "./ProComponent";
import {
  Endo,
  force,
  functor$,
  HKT1,
  mapTo,
  mapToFalse,
  Natural,
  option,
  pipe,
  Real,
  unit,
} from "@chongming/fp";
import { useCallback, useMemo, useRef, useState, FC } from "react";
import { DateTime } from "luxon";
import { HTMLAttributes } from "react";
import { InputHTMLAttributes } from "react";
import { string } from "@chongming/builtins";
import { affine, get, getOption, iso, prism, set } from "@chongming/optics";
import { number$, S$, schema$, string$, struct$ } from "@chongming/schemable";
import { useEffect } from "react";
import { ChangeEvent } from "react";

// builder pattern, algebra
export interface InputBuilder<T> {
  id(id: string): InputBuilder<T>;
  name(name: string): InputBuilder<T>;
  disabled(): InputBuilder<T>;
  build(): T;
}

const ModelProps = {
  id: S$.optional(S$.string),
  name: S$.optional(S$.string),
  disabled: S$.optional(S$.unit),
};

const Schema = S$.struct(ModelProps);

// initial object
type Model = schema$.TypeOf<typeof Schema>;

const ModelBuilder: InputBuilder<Model> = force(() => {
  function make(model: Model): InputBuilder<Model> {
    const { id, name, disabled } = model;
    return {
      id(id) {
        return make({ id: option.some(id), name, disabled });
      },
      name(name) {
        return make({ id, name: option.some(name), disabled });
      },
      disabled() {
        return make({ id, name, disabled: option.some(unit) });
      },
      build: mapTo(model),
    };
  }

  const defaults = make({
    id: option.none(),
    name: option.none(),
    disabled: option.none(),
  });
  return defaults;
});

interface InputBuilderK1 extends HKT1 {
  readonly R: InputBuilder<this[0]>;
}

const Functor: functor$.Functor1$<InputBuilderK1> = {
  map(f, $) {
    return {
      id(id) {
        return Functor.map(f, $.id(id));
      },
      name(name) {
        return Functor.map(f, $.name(name));
      },
      disabled() {
        return Functor.map(f, $.disabled());
      },
      build() {
        return f($.build());
      },
    };
  },
};

export const NonEmptyTextBuilder: InputBuilder<
  FC<{
    state: option.Option<string>;
    onUpdate: (value: option.Option<string>) => void;
  }>
> = Functor.map(({ id, name }) => {
  const id_ = option.toUndefined(id);
  const name_ = option.toUndefined(name);
  return ({ state, onUpdate }) => {
    const value = useMemo(
      () => pipe(state).then(option.getOrElse(() => string.empty)).done,
      [state]
    );
    return (
      <input
        id={id_}
        name={name_}
        type="text"
        value={value}
        onChange={(e) => {
          const v = pipe(e.target.value)
            .then(option.fromNullable)
            .then(
              option.chain(option.fromPredicate((x) => x !== string.empty))
            ).done;
          onUpdate(v);
        }}
      ></input>
    );
  };
}, ModelBuilder);

export type InputComponent<T> = ProComponent<T, T>;

export const nonEmptyText: FC<{
  name: string;
  id: string;
  state: option.Option<string>;
  onUpdate: (value: option.Option<string>) => void;
}> = ({ name, id, state, onUpdate }) => {
  const value = useMemo(
    () => pipe(state).then(option.getOrElse(() => string.empty)).done,
    [state]
  );
  return (
    <input
      id={id}
      name={name}
      type="text"
      value={value}
      onChange={(e) => {
        const v = pipe(e.target.value)
          .then(option.fromNullable)
          .then(
            option.chain(option.fromPredicate((x) => x !== string.empty))
          ).done;
        onUpdate(v);
      }}
    ></input>
  );
};

export const text =
  ({
    name,
    id,
  }: {
    name: string;
    id: string;
  }): InputComponent<option.Option<string>> =>
  ({ state, onEvent }) => {
    return (
      <input
        id={id}
        name={name}
        type="text"
        value={option.toUndefined(state)}
        onChange={(e) => {
          onEvent(option.fromNullable(e.target.value));
        }}
      ></input>
    );
  };

export const date: FC<{
  id?: HTMLAttributes<HTMLInputElement>["id"];
  name?: InputHTMLAttributes<HTMLInputElement>["name"];
  className?: HTMLAttributes<HTMLInputElement>["className"];
  state: option.Option<DateTime>;
  onEvent: (t: option.Option<DateTime>) => void;
}> = ({ name, id, state, onEvent }) => {
  const pattern = "yyyy-LL-dd";
  const v = useMemo(
    () =>
      pipe(state)
        .then(option.map((d) => d.toFormat(pattern)))
        .then(option.getOrElse(() => "")).done,
    [state]
  );
  return (
    <input
      id={id}
      name={name}
      type="date"
      value={v}
      onChange={(e) => {
        const d = pipe(e.target.value)
          .then((v) => DateTime.fromFormat(v, pattern))
          .then(option.fromRefinement((d): d is DateTime => d.isValid)).done;
        onEvent(d);
      }}
    ></input>
  );
};

export const number: FC<{
  id?: HTMLAttributes<HTMLInputElement>["id"];
  name?: InputHTMLAttributes<HTMLInputElement>["name"];
  className?: HTMLAttributes<HTMLInputElement>["className"];
  state: option.Option<number>;
  onEvent: (t: option.Option<number>) => void;
}> = ({ id, name, state, onEvent }) => {
  const v = useMemo(
    () =>
      pipe(state)
        .then(option.map((x) => x.toString()))
        .then(option.getOrElse(() => "")).done,
    [state]
  );
  const [internalState, setInternalState] = useState(v);
  useEffect(() => {
    return () => {
      console.log("unmount");
    };
  }, []);
  return (
    <input
      id={id}
      name={name}
      type="number"
      value={v}
      onChange={(e) => {
        console.log(e.target.value);
        const parsedValue = pipe(parseFloat(e.target.value)).then(
          option.fromRefinement((x): x is number => !Number.isNaN(x))
        ).done;
        onEvent(parsedValue);
      }}
    ></input>
  );
};

export const real: FC<{
  id?: HTMLAttributes<HTMLInputElement>["id"];
  name?: InputHTMLAttributes<HTMLInputElement>["name"];
  className?: HTMLAttributes<HTMLInputElement>["className"];
  state: option.Option<Real>;
  onEvent: (e: option.Option<Real>) => void;
}> = ({ name, id, className, state, onEvent }) => {
  const [value, setValue] = useState(
    () =>
      pipe(state)
        .then(option.map((n) => n.toString()))
        .then(option.getOrElse(() => string.empty)).done
  );
  useEffect(() => {
    setValue(
      () =>
        pipe(state)
          .then(option.map((n) => n.toString()))
          .then(option.getOrElse(() => string.empty)).done
    );
  }, [state]);
  return (
    <input
      id={id}
      name={name}
      type="number"
      className={className}
      value={value}
      onChange={(e) => {
        const v = getOption(number$.PrismFromString.real)(e.target.value);
        const effect = option.unbuild(v, {
          Some: (v_) => () => {
            onEvent(option.some(v_));
          },
          None: (_) => () => {
            if (e.target.value === "") {
              onEvent(option.none());
            } else {
              setValue(e.target.value);
            }
          },
        });
        effect();
      }}
    ></input>
  );
};

export const natural: FC<{
  id?: HTMLAttributes<HTMLInputElement>["id"];
  name?: InputHTMLAttributes<HTMLInputElement>["name"];
  className?: HTMLAttributes<HTMLInputElement>["className"];
  state: option.Option<Natural>;
  onEvent: (e: Natural) => void;
}> = ({ name, id, className, state, onEvent }) => {
  const [value, setValue] = useState(
    () =>
      pipe(state)
        .then(option.map((n) => n.toString()))
        .then(option.getOrElse(() => string.empty)).done
  );
  const elRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    setValue(
      () =>
        pipe(state)
          .then(option.map((n) => n.toString()))
          .then(option.getOrElse(() => string.empty)).done
    );
  }, [state]);
  return (
    <input
      id={id}
      name={name}
      type="number"
      step={1}
      ref={elRef}
      className={className}
      value={value}
      onChange={(e) => {
        const v = getOption(number$.PrismFromString.natural)(e.target.value);
        const effect = option.unbuild(v, {
          Some: (v_) => () => {
            const el = elRef.current;
            if (el) {
              el.setCustomValidity("");
              el.reportValidity();
            }
            onEvent(v_);
          },
          None: (_) => () => {
            const el = elRef.current;
            if (el) {
              el.setCustomValidity("invalid");
              el.reportValidity();
            }
            setValue(e.target.value);
          },
        });
        effect();
      }}
    ></input>
  );
};

export const checkbox1: FC<{
  state: boolean;
  onUpdate: (value: boolean) => void;
}> = ({ state, onUpdate }) => {
  return (
    <input
      type="checkbox"
      checked={state}
      onChange={(e) => {
        onUpdate(e.target.checked);
      }}
    />
  );
};

export function checkbox<T>({
  state,
  onChange,
  optic,
}: {
  state: T;
  onChange: (u: Endo<T>) => void;
  optic: affine.AffineC<T, boolean>;
}) {
  const checked = useMemo(() => {
    return pipe(getOption(optic)(state)).then(
      option.getOrElse<boolean>(mapToFalse)
    ).done;
  }, [state, optic]);
  const onChange_ = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      onChange(set(optic)(e.target.checked));
    },
    [optic, onChange]
  );
  return <input type="checkbox" checked={checked} onChange={onChange_} />;
}
