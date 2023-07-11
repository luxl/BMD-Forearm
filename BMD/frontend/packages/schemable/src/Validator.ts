import { option, HKT1, identity$, either, HKT2, Real, Integer, Positive, Unit, Partial2K2 } from "@chongming/fp"
import { DateTime } from "luxon"
import { schema$, struct$, tagsum$, number$, string$ } from "."

export type Result<A> = {
    error: option.Option<[string, string][]>
    value: A
}

export const concatErrors = (e1: option.Option<[string, string][]>) => (e2: option.Option<[string, string][]>) => option.unbuild(
    e1, {
    None: () => e2,
    Some: v => option.unbuild(
        e2, {
        None: () => e1,
        Some: vs => option.some(v.concat(vs))
    }
    )
}
)

export const result = <A,>(a: A) => (e: option.Option<[string, string][]>): Result<A> => ({
    error: e,
    value: a
})

export type ErrosMap<K extends string> = {
    [k in K]: [string, string]
}

export type ValidatorParser<A, B = A> = (a: A) => Result<B>
export type ValidatorPrevParser<A, B = A> = (de: ValidatorDefErrors) => (a: A) => Result<B>

export type SpecialValidator<A> = {
    min: (n: number | A) => (a: A) => boolean,
    max: (n: number | A) => (a: A) => boolean
    length: (n: number) => (a: A) => boolean
    startWith: (start: A) => (a: A) => boolean
    endWith: (end: A) => (a: A) => boolean
    multipleof: (n: number) => (a: A) => boolean
    nonEmpty: () => (a: A) => boolean
    strict: () => (a: A) => boolean
}

export const notImplemented = (s: string) => (..._: any) => (_: any) => {
    throw new Error(`${s} not implemented.`);
}

export const notImplementedSpecialValidator = <A,>(name: string): SpecialValidator<A> => ({
    min: notImplemented(`${name} min`),
    max: notImplemented(`${name} max`),
    length: notImplemented(`${name} length`),
    startWith: notImplemented(`${name} startWith`),
    endWith: notImplemented(`${name} endWith`),
    multipleof: notImplemented(`${name} multipleof`),
    nonEmpty: notImplemented(`${name} nonEmpty`),
    strict: notImplemented(`${name} strict`),
})

export const numberSpecialValidator = (name: string): SpecialValidator<number> => ({
    min: n => $ => n <= $,
    max: n => $ => n >= $,
    length: notImplemented(`${name} length`),
    startWith: notImplemented(`${name} startWith`),
    endWith: notImplemented(`${name} endWith`),
    multipleof: n => $ => $ % n === 0,
    nonEmpty: notImplemented(`${name} nonEmpty`),
    strict: notImplemented(`${name} strict`),
})

export const ensureValueisNumber = (n: any) => (err: string) => {
    if (typeof (n) !== "number") {
        throw Error(err)
    }
    else {
        return n
    }
}

export const stringSpecialValidator = (name: string): SpecialValidator<string> => ({
    min: n => $ => ensureValueisNumber(n)("string max must be a number value!") <= $.length,
    max: n => $ => ensureValueisNumber(n)("string max must be a number value!") >= $.length,
    length: n => $ => n === $.length,
    startWith: s => $ => $.startsWith(s),
    endWith: s => $ => $.endsWith(s),
    multipleof: notImplemented(`${name} multipleof`),
    nonEmpty: notImplemented(`${name} nonEmpty`),
    strict: notImplemented(`${name} strict`),
})

export const datetimeSpecianlValidator = (name: string): SpecialValidator<DateTime> => ({
    min: n => $ => {
        if (typeof (n) === "number" && !DateTime.isDateTime(n)) {
            throw Error(`${name} max must be a Date!`)
        }
        else {
            return n <= $
        }
    },
    max: n => $ => {
        if (typeof (n) === "number" && !DateTime.isDateTime(n)) {
            throw Error(`${name} min must be a Date!`)
        }
        else {
            return n >= $
        }
    },
    length: notImplemented(`${name} length`),
    startWith: notImplemented(`${name} startWith`),
    endWith: notImplemented(`${name} endWith`),
    multipleof: notImplemented(`${name} multipleof`),
    nonEmpty: notImplemented(`${name} nonEmpty`),
    strict: notImplemented(`${name} strict`),
})

export type SpecialValidatorToValidator<X, A, B> = {
    [k in keyof X]: X[k] extends (...arg: any) => (a: any) => boolean ? (...p: Parameters<X[k]>) => Validator<A, B> : never
}

export interface SpecialValidatorK1 extends HKT1 {
    readonly R: SpecialValidator<this[0]>
}

export const isTimestampISO8601 = (s: string) => {
    const datePattern = /\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z)/;
    return typeof (s) == "string" && datePattern.test(s);
}

export const specialValidator$: schema$.Algebra1$<SpecialValidatorK1> = {
    null: notImplementedSpecialValidator("null"),
    nullable: <A,>(item: SpecialValidator<A & {}>): SpecialValidator<A | null | undefined> => ({
        min: n => $ => $ === null || $ === undefined ? true : item.min(ensureValueisNumber(n)("nullable max must be a number value!"))($),
        max: n => $ => $ === null || $ === undefined ? true : item.max(ensureValueisNumber(n)("nullable max must be a number value!"))($),
        length: n => $ => $ === null || $ === undefined ? true : item.length(n)($),
        startWith: s => $ => $ === null || $ === undefined || s === null || s === undefined ? true : item.startWith(s)($),
        endWith: s => $ => $ === null || $ === undefined || s === null || s === undefined ? true : item.endWith(s)($),
        multipleof: n => $ => $ === null || $ === undefined ? true : item.multipleof(n)($),
        nonEmpty: () => $ => $ === null || $ === undefined ? false : item.nonEmpty()($),
        strict: () => $ => $ === null || $ === undefined ? true : item.strict()($),
    }),

    optional: <A,>(x: SpecialValidator<A & {}>): SpecialValidator<option.Option<NonNullable<A>>> => ({
        min: n => $ => option.unbuild($, {
            None: () => true,
            Some: v => x.min(ensureValueisNumber(n)("optional max must be a number value!"))(v)
        }),
        max: n => $ => option.unbuild($, {
            None: () => true,
            Some: v => x.max(ensureValueisNumber(n)("optional max must be a number value!"))(v)
        }),
        length: n => $ => option.unbuild($, {
            None: () => true,
            Some: v => x.length(n)(v)
        }),
        startWith: s => $ => option.unbuild($, {
            None: () => true,
            Some: v => option.unbuild(
                s, {
                None: () => true,
                Some: sv => x.startWith(sv)(v)
            }
            )
        }),
        endWith: s => $ => option.unbuild($, {
            None: () => true,
            Some: v => option.unbuild(
                s, {
                None: () => true,
                Some: sv => x.endWith(sv)(v)
            }
            )
        }),
        multipleof: n => $ => option.unbuild($, {
            None: () => true,
            Some: v => x.multipleof(n)(v)
        }),
        nonEmpty: () => $ => option.unbuild($, {
            None: () => false,
            Some: v => x.nonEmpty()(v)
        }),
        strict: () => $ => option.unbuild($, {
            None: () => true,
            Some: v => x.strict()(v)
        }),
    }),
    false: notImplementedSpecialValidator("false"),
    true: notImplementedSpecialValidator("true"),
    boolean: notImplementedSpecialValidator("boolean"),
    real: numberSpecialValidator("real"),
    zero: numberSpecialValidator("zero"),
    one: numberSpecialValidator("one"),
    integer: numberSpecialValidator("integer"),
    positive: numberSpecialValidator("positive"),
    negative: numberSpecialValidator("negative"),
    nonNegative: numberSpecialValidator("nonNegative"),
    natural: numberSpecialValidator("natural"),
    even: numberSpecialValidator("even"),
    odd: numberSpecialValidator("odd"),
    number: numberSpecialValidator("number"),
    literalBoolean: function <A extends readonly [boolean, ...boolean[]]>(...values: A): SpecialValidator<A[number]> {
        throw new Error('Function not implemented.');
    },
    literalNumber: function <A extends readonly [number, ...number[]]>(...values: A): SpecialValidator<A[number]> {
        throw new Error('Function not implemented.');
    },
    literalString: function <A extends readonly [string, ...string[]]>(...values: A): SpecialValidator<A[number]> {
        throw new Error('Function not implemented.');
    },
    uuid: stringSpecialValidator("uuid"),
    timestampISO8601: {
        min: n => $ => {
            if (typeof (n) === "number" || !isTimestampISO8601(n)) {
                throw Error("timestampISO8601 max be a Date!")
            }
            else {
                return (new Date(n)) <= (new Date($))
            }
        },
        max: n => $ => {
            if (typeof (n) === "number" || !isTimestampISO8601(n)) {
                throw Error("timestampISO8601 max be a Date!")
            }
            else {
                return (new Date(n)) >= (new Date($))
            }
        },
        length: notImplemented(`timestampISO8601 length`),
        startWith: notImplemented(`timestampISO8601 startWith`),
        endWith: notImplemented(`timestampISO8601 endWith`),
        multipleof: notImplemented(`timestampISO8601 multipleof`),
        nonEmpty: notImplemented(`timestampISO8601 nonEmpty`),
        strict: notImplemented(`timestampISO8601 strict`),
    },
    string: stringSpecialValidator("string"),
    struct: <S,>(properties: struct$.Struct1$<SpecialValidatorK1, S>): SpecialValidator<struct$.Struct1$<identity$.IdentityK1, S>> => ({
        min: n => $ => ensureValueisNumber(n)("struct max must be a number value!") >= Object.keys($).length,
        max: n => $ => ensureValueisNumber(n)("struct min must be a number value!") <= Object.keys($).length,
        length: n => $ => ensureValueisNumber(n)("struct length must be a number value!") == Object.keys($).length,
        startWith: notImplemented(`struct length`),
        endWith: notImplemented(`struct length`),
        multipleof: notImplemented(`struct length`),
        nonEmpty: () => $ => Object.keys($).length == 0 ? false : true,
        strict: () => $ => {
            const $keys = Object.keys($)
            const propertiesKeys = Object.keys(properties)
            return $keys.length == propertiesKeys.length //&& propertiesKeys.reduce((last, k) => last && $keys.includes(k), true)
        }
    }),
    array: <A,>(item: SpecialValidator<A>): SpecialValidator<readonly A[]> => ({
        min: n => $ => ensureValueisNumber(n)("struct max must be a number value!") >= $.length,
        max: n => $ => ensureValueisNumber(n)("struct min must be a number value!") <= $.length,
        length: n => $ => ensureValueisNumber(n)("struct length must be a number value!") == $.length,
        startWith: notImplemented(`array length`),
        endWith: notImplemented(`array length`),
        multipleof: notImplemented(`array length`),
        nonEmpty: () => $ => $.length == 0 ? false : true,
        strict: notImplemented(`array strict`),
    }),
    tagsum: function <A extends Record<string, unknown>>(memebers: struct$.Struct1$<SpecialValidatorK1, A>): SpecialValidator<tagsum$.TagSum<A>> {
        throw new Error('Function not implemented.');
    },
    datetime: datetimeSpecianlValidator("datetime"),
    age: numberSpecialValidator("age"),
    birthday: datetimeSpecianlValidator("birthday"),
    unit: notImplementedSpecialValidator("unit"),
}

export type GetErrorKeys<X> = keyof X extends string ? `${keyof X}Error` : never

export type ValidatorDefErrors =
    ErrosMap<
        "requiredError"
        | "typeError"
        | GetErrorKeys<SpecialValidator<unknown>>
    >


export const validatorDefErrors: ValidatorDefErrors = ({
    requiredError: ["", "value required!"],
    typeError: ["", "incorrect type!"],
    maxError: ["", "incorrect max!"],
    minError: ["", "incorrect min!"],
    lengthError: ["", "incorrect length!"],
    startWithError: ["", "Incorrect start!"],
    endWithError: ["", "Incorrect end!"],
    multipleofError: ["", "Incorrect multipleof!"],
    nonEmptyError: ["", "NonEmpty Error!"],
    strictError: ["", "strict Error!"]
})

export const replaceErrors = (le: ValidatorDefErrors) => (ce: Partial<ValidatorDefErrors>): ValidatorDefErrors => {
    const res = Object.fromEntries(
        Object.entries(le).map(([k, v]) => {
            const key = k as keyof (typeof le)
            return ce[key] === undefined ? [k, v] : [k, ce[key]]
        }))
    return res as ValidatorDefErrors
}

export type Validator<A, B> = {
    specialValidators: SpecialValidator<B>
    parse: ValidatorParser<A, B>
    parseToEither: (a: A) => either.Either<[string, string][], B>
    refine: (f: (a: B) => boolean) => (fe: (de: ValidatorDefErrors, a: B) => [string, string]) => Validator<A, B>
    defErr: ValidatorDefErrors
    setErrors: (ve: Partial<ValidatorDefErrors>) => Validator<A, B>
    trim: () => Validator<A, string>
    //allowNaN : () => Validator<A,number>
    extend: <X, Y>(x: Validator<X, Y>) => Validator<A & X, B & Y>
    // pick : <X extends keyof A>(ks : X[]) => Validator<Pick<A,X>>
    // omit : <X extends keyof A>(ks : X[]) => Validator<Omit<A,X>>  
    // partial : () => Validator<Partial<A>>  
    // requiered : () => Validator<Required<A>>
    // allowUnknownKeys : () => Validator<A>
    // ignoreErrors : () => Validator<A>

    transform: <C>(f: (a: B) => C) => (sv: SpecialValidator<C>) => Validator<A, C>
    // default : (a : A) => Validator<A>

} & SpecialValidatorToValidator<SpecialValidator<B>, A, B>


export const validator = <A, B = A>(par: ValidatorPrevParser<A, B>) => (de: ValidatorDefErrors) => (sv: SpecialValidator<B>): Validator<A, B> => {
    const self = () => validator(par)(de)(sv)
    return ({
        specialValidators: sv,
        parse: par(de),
        parseToEither: a => {
            const doPar = par(de)(a)
            return option.unbuild(
                doPar.error, {
                None: () => either.right(doPar.value),
                Some: e => either.left(e)
            }
            )
        },
        refine: (f: (a: B) => boolean) => (fe: (de: ValidatorDefErrors, a: B) => [string, string]) =>
            validator<A, B>(de => a => {
                const last = par(de)(a)
                return f(last.value)
                    ? last
                    : result(last.value)(concatErrors(last.error)(option.some([fe(de, last.value)])))

            })(de)(sv),
        defErr: de,
        setErrors: ne => validator(par)(replaceErrors(de)(ne))(sv),
        max: n => self().refine($ => sv.max(n)($))((de, $) => de.maxError),
        min: n => self().refine($ => sv.min(n)($))((de, $) => de.minError),
        length: n => self().refine($ => sv.length(n)($))((de, $) => de.lengthError),
        startWith: a$ => self().refine($ => sv.startWith(a$)($))((de, $) => de.startWithError),
        endWith: a$ => self().refine($ => sv.endWith(a$)($))((de, $) => de.endWithError),
        multipleof: n => self().refine($ => sv.multipleof(n)($))((de, $) => de.multipleofError),
        nonEmpty: () => self().refine($ => sv.nonEmpty()($))((de, $) => de.nonEmptyError),
        strict: () => self().refine($ => sv.strict()($))((de, _) => de.strictError),
        transform: <C,>(f: (a: B) => C) => (sv: SpecialValidator<C>) =>
            validator<A, C>(de => a => {
                const last = par(de)(a)
                return result(f(last.value))(last.error)
            })(de)(sv),
        trim: () => self().transform<string>($ => {
            if (typeof ($) !== "string") {
                throw (`value type is not a string! got type ${typeof ($)}`)
            }
            else {
                return $.trim()
            }
        })(specialValidator$.string),
        // allowNaN : () => {
        //   throw ("allowNaN not implemented yet")
        // },
        extend: <X, Y>(xv: Validator<X, Y>) => {
            const selfStruct = self() as struct$.Struct1$<Partial2K2<ValidatorK2, B>, A>
            const xvStruct = xv as struct$.Struct1$<Partial2K2<ValidatorK2, Y>, X>
            const properties = {
                ...selfStruct,
                ...xvStruct
            } as struct$.Struct1$<ValidatorK11, A & X>

            return validator<A & X, B & Y>(_ => $ => {
                const aResult = structValidate<A, B>(selfStruct)($)
                const bResult = structValidate<X, Y>(xvStruct)($)
                const mixVal = {
                    ...aResult.value,
                    ...bResult.value
                }

                return result(mixVal)(concatErrors(aResult.error)(bResult.error))
            })(de)(specialValidator$.struct<B & Y>(
                Object.fromEntries(
                    Object.keys(properties).map(k => {
                        const key = k as keyof (typeof properties)
                        const val = properties[key]
                        return [key, val.specialValidators]
                    })
                ) as {} as struct$.Struct1$<SpecialValidatorK1, B & Y>
            ))
        }
    })
}

export const structValidate = <A, B>(va: struct$.Struct1$<Partial2K2<ValidatorK2, B>, A>) => ($: struct$.Struct1$<identity$.IdentityK1, A>): Result<B> => Object.entries($)
    .reduce<Result<B>>(
        (last, [k, v]) => {
            const k$ = k as keyof A
            const v$ = v as A[typeof k$]
            const valid = va[k$].parse(v$)
            const concatObj = {
                ...last.value,
                ...valid.value
            }
            return result(concatObj)(concatErrors(last.error)(valid.error))
        },
        result<B>({} as B)(option.none())
    )

export const initValidator = <A,>(sv: SpecialValidator<A>) => validator<A>(_ => a => result(a)(option.none()))(validatorDefErrors)(sv)

export const notNullValidator = <A,>(sv: SpecialValidator<A>) => initValidator<A>(sv).refine($ => typeof ($) !== "undefined" && $ !== null)($ => $.requiredError)

export interface ValidatorK2 extends HKT2 {
    readonly R: Validator<this[0], this[1]>
}

export interface ValidatorK11 extends HKT1 {
    readonly R: Validator<this[0], this[0]>
}

export const isValidNumber = ($: any) => typeof ($) === "number" && !isNaN($)
export const isNatural = ($: any) => isValidNumber($) && $ >= 0 && Number.isInteger($)

export const isValidUUID = ($: string) => typeof ($) === "string" && (/^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/gi).test($)
export const val$: schema$.Algebra1$<ValidatorK11> = {
    null: initValidator<null | undefined>(specialValidator$.null).refine($ => $ == null)($ => $.typeError),
    nullable: <A,>(item: Validator<A & {}, A & {}>) => validator<A | null | undefined, A | null | undefined>(_ => a => result(a)((a === null || a === undefined) ? option.none() : item.parse(a).error))(validatorDefErrors)(
        specialValidator$.nullable<A>(item.specialValidators)
    ),
    optional: <A,>(x: Validator<A & {}, A & {}>) => validator<option.Option<NonNullable<A>>, option.Option<NonNullable<A>>>(_ => a => result(a)(
        option.unbuild(
            a,
            {
                None: () => option.none(),
                Some: v => x.parse(v).error
            }
        )
    ))(validatorDefErrors)(specialValidator$.optional<A>(x.specialValidators)),
    false: notNullValidator<false>(specialValidator$.false).refine($ => $ === false)((de, _) => de.typeError),
    true: notNullValidator<true>(specialValidator$.true).refine($ => $ === true)((de, _) => de.typeError),
    boolean: notNullValidator<boolean>(specialValidator$.boolean).refine($ => typeof ($) === "boolean")((de, _) => de.typeError),
    real: notNullValidator<Real>(specialValidator$.real).refine($ => isValidNumber($) && isFinite($))((de, _) => de.typeError),
    zero: notNullValidator<0>(specialValidator$.zero).refine($ => isValidNumber($) && $ === 0)((de, _) => de.typeError),
    one: notNullValidator<1>(specialValidator$.one).refine($ => isValidNumber($) && $ === 1)((de, _) => de.typeError),
    integer: notNullValidator<Integer>(specialValidator$.integer).refine($ => isValidNumber($) && Number.isInteger($))((de, _) => de.typeError),
    positive: notNullValidator<Positive>(specialValidator$.positive).refine($ => isValidNumber($) && $ > 0)((de, _) => de.typeError),
    negative: notNullValidator<number$.Negative>(specialValidator$.negative).refine($ => isValidNumber($) && $ < 0)((de, _) => de.typeError),
    nonNegative: notNullValidator<number$.NonNegative>(specialValidator$.nonNegative).refine($ => isValidNumber($) && $ >= 0)((de, _) => de.typeError),
    natural: notNullValidator<number$.Natural>(specialValidator$.natural).refine(isNatural)((de, _) => de.typeError),
    even: notNullValidator<number$.Even>(specialValidator$.even).refine($ => isValidNumber($) && $ % 2 === 0)((de, _) => de.typeError),
    odd: notNullValidator<number$.Odd>(specialValidator$.odd).refine($ => isValidNumber($) && $ % 2 === 1)((de, _) => de.typeError),
    number: notNullValidator<number>(specialValidator$.number).refine(isValidNumber)((de, _) => de.typeError),
    uuid: notNullValidator<string$.UUID>(specialValidator$.uuid).refine(isValidUUID)((de, _) => de.typeError),
    timestampISO8601: notNullValidator<string$.TimeStampISO8601>(specialValidator$.timestampISO8601).refine(isTimestampISO8601)((de, _) => de.typeError),
    string: notNullValidator<string>(specialValidator$.string).refine($ => typeof ($) === "string")((de, _) => de.typeError),
    struct: <S,>(properties: struct$.Struct1$<ValidatorK11, S>) => validator<struct$.Struct1$<identity$.IdentityK1, S>, struct$.Struct1$<identity$.IdentityK1, S>>(de => $ => Object.entries($)
        .reduce<Result<S>>(
            (last, [k, v]) => {
                const k$ = k as keyof S;
                const v$ = v as S[typeof k$];
                const valid = properties[k$].parse(v$);
                const errs = concatErrors(last.error)(valid.error);
                const addDefKeys: option.Option<[string, string][]> = option.unbuild(
                    errs, {
                    None: () => option.none(),
                    Some: ev => option.some(ev.map(([evk, evv]) => evk ? [evk, evv] : [k, evv]))
                }
                )
                return result($)(addDefKeys);
            },
            result($)(option.none())
        )
    )(validatorDefErrors)(specialValidator$.struct(
        Object.fromEntries(
            Object.keys(properties).map(k => {
                const key = k as keyof (typeof properties);
                const val = properties[key];
                return [key, val.specialValidators];
            })
        )
    )),
    array: <A,>(item: Validator<A, A>): Validator<readonly A[], readonly A[]> => validator<readonly A[], readonly A[]>(de => $ => {
        if (Array.isArray($)) {
            return $.reduce<Result<A[]>>(
                (last, curr) => {
                    const currResult = item.parse(curr);
                    return result(last.value.concat([currResult.value]))(
                        concatErrors(last.error)(currResult.error)
                    );
                },
                result<A[]>([])(option.none())
            );

        }
        else {
            return result($)(option.some([de.typeError]));
        }
    })(validatorDefErrors)(specialValidator$.array(item.specialValidators)),

    datetime: notNullValidator<DateTime>(specialValidator$.datetime).refine($ => $.isValid)((de, _) => de.typeError),
    age: notNullValidator<number$.Natural>(specialValidator$.age).refine(isNatural)((de, _) => de.typeError),
    birthday: notNullValidator<DateTime>(specialValidator$.birthday).refine($ => $.isValid)((de, _) => de.typeError).max(DateTime.now()),
    unit: notNullValidator<Unit>(specialValidator$.unit).refine($ => JSON.stringify($) === "{}")((de, _) => de.typeError),
    literalBoolean: function <A extends readonly [boolean, ...boolean[]]>(...values: A): Validator<A[number], A[number]> {
        throw new Error('literalBoolean Validation not implemented.');
    },
    literalNumber: function <A extends readonly [number, ...number[]]>(...values: A): Validator<A[number], A[number]> {
        throw new Error('literalNumber Validation not implemented.');
    },
    literalString: function <A extends readonly [string, ...string[]]>(...values: A): Validator<A[number], A[number]> {
        throw new Error('literalString Validation not implemented.');
    },
    tagsum: function <A extends Record<string, unknown>>(memebers: struct$.Struct1$<ValidatorK11, A>): Validator<tagsum$.TagSum<A>, tagsum$.TagSum<A>> {
        throw new Error('tagsum Validation not implemented.');
    }
}

export type inferType<P> = P extends Validator<infer F, infer _> ? F : never
