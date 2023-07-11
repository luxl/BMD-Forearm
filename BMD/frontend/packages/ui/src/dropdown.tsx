import { array } from "@chongming/builtins";
import { Endo, mapTo, option, pipe } from "@chongming/fp";
import { get, getOption, lens, prism, set } from "@chongming/optics";
import { useMemo } from "react";

export function NumberOptions<T, V extends number>({
  id,
  name,
  value,
  optic,
  onChange,
  disabled,
  className,
  options,
}: {
  value: T;
  onChange: (u: Endo<T>) => void;
  optic: lens.LensC<T, option.Option<V>>;
  options: readonly V[];
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
}) {
  const v = useMemo(() => {
    return pipe(value)
      .then(get(optic))
      .then(option.getOrElse(mapTo<string | V>(""))).done;
  }, [value, optic]);
  const existedInOptions = useMemo(
    () => pipe(options).then(array.elem((x) => x === v)).done,
    [options, v]
  );
  return (
    <select
      className={className}
      name={name}
      id={id}
      disabled={disabled}
      value={v}
      onChange={(e) => {
        if (e.target.value === "") {
          onChange(set(optic)(option.none<V>()));
        } else {
          onChange(set(optic)(option.some(parseFloat(e.target.value) as V)));
        }
      }}
      autoComplete="on"
    >
      {
        pipe(options)
          .then(
            array.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))
          )
          .then(
            array.concat(
              existedInOptions
                ? array.empty()
                : array.of(
                    <option key="" value="">
                      {v}
                    </option>
                  )
            )
          ).done
      }
    </select>
  );
}
