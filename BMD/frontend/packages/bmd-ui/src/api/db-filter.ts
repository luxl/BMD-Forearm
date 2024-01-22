import z, { ZodTypeDef } from "zod"

export const dBFilterSchema = z.object({
  Pname: z.string(),
  Where: z.array(z.string()).nullable().optional(),
  Fuzzy: z
    .array(z.object({ Key: z.string(), Value: z.string() }))
    .nullable()
    .optional(),
  OrderBy: z.array(z.string()).nullable().optional(),
  Page: z
    .object({
      PageSize: z.number(),
      PageIndex: z.number(),
    })
    .nullable()
    .optional(),
})
export type dBFilter = z.infer<typeof dBFilterSchema>

function isZodEmptyAble(
  val: z.Schema,
): val is z.ZodOptional<z.ZodTypeAny> | z.ZodNullable<z.ZodTypeAny> {
  return "unwrap" in val
}

function isZodObject(val: z.Schema): val is z.AnyZodObject {
  return "keyof" in val
}

function isZodArray(val: z.Schema): val is z.ZodArray<any, any> {
  return "element" in val
}

type DBPage = {
  PageSize: number
  PageIndex: number
}

type FuzzyMap = {
  Key: string
  Value: string
}

type DBFilter$ = {
  Pname: string
  Where?: string[] | undefined
  Fuzzy?: FuzzyMap[] | undefined
  OrderBy?: string[] | undefined
  Page?: DBPage | undefined
}

const KeyGetterTag = Symbol(" ")

export type SimpleKeyGetter<T> = {
  [KeyGetterTag]: string
} & {
  [k in keyof T]: KeyGetter<T[k]>
}

export type KeyGetter<T> = T extends (infer L)[]
  ? {
      [KeyGetterTag]: string
      Where: (
        f: (k: KeyGetter<L>, $: WhereMaker) => WhereNextMaker,
      ) => KeyGetter<T>
      //Contains : (l : L)
      Any: () => KeyGetter<boolean>
    }
  : SimpleKeyGetter<T>

export const F = {
  true: { [KeyGetterTag]: "true" } as SimpleKeyGetter<true>,
  false: { [KeyGetterTag]: "false" } as SimpleKeyGetter<false>,
}

const keyGetter =
  <T>(ti: z.ZodType<T>) =>
  (pnameIndex: number) =>
  (last: string): KeyGetter<T> => {
    const t = filterOp(ti)
    if (isZodArray(t)) {
      // console.log(`isZodArray >> ${last}`)

      return {
        Where: (f) => {
          let pname = `v${pnameIndex + 1}`
          let k = f(
            keyGetter(t.element)(pnameIndex + 1)(pname),
            whereMaker$(pname),
          )
          // console.log(`last:>> ${last}  k:>> ${k}`)
          return keyGetter(t)(pnameIndex)(`${last}.Where(${k.done})`)
        },
        Any: () => keyGetter(z.boolean())(pnameIndex)(`${last}.Any()`),
      } as KeyGetter<T>
    } else if (isZodObject(t)) {
      const subs = (t.keyof().options as string[]).map((k) => {
        const tk = k as keyof T
        return [
          tk,
          keyGetter<T[keyof T]>(t.shape[tk])(pnameIndex)(`${last}.${k}`),
        ] as const
      })
      const subMaker = Object.fromEntries(subs) as {
        [k in keyof T]: KeyGetter<T[k]>
      }
      return {
        ...subMaker,
        [KeyGetterTag]: last,
      } as KeyGetter<T>
    } else {
      return { [KeyGetterTag]: last } as KeyGetter<T>
    }
  }

const simpleKeyGetter =
  <T>(t: z.ZodType<T>) =>
  (pnameIndex: number) =>
  (last: string): SimpleKeyGetter<T> =>
    keyGetter<T>(t)(pnameIndex)(last) as SimpleKeyGetter<T>

type WhereMakerOp<T> = ">" | ">=" | "<" | "<=" | "==" | "!="

type WhereMaker = <T, K extends KeyGetter<T>>(
  k: K,
  ...args: K extends
    | SimpleKeyGetter<boolean>
    | SimpleKeyGetter<true>
    | SimpleKeyGetter<false>
    ? [WhereMakerOp<T>?, T?]
    : [WhereMakerOp<T>, T]
) => WhereNextMaker

type WhereNextMaker = {
  "||": <T, K extends KeyGetter<T>>(
    k: K,
    ...args: K extends
      | SimpleKeyGetter<boolean>
      | SimpleKeyGetter<true>
      | SimpleKeyGetter<false>
      ? [WhereMakerOp<T>?, T?]
      : [WhereMakerOp<T>, T]
  ) => WhereNextMaker
  "&&": <T, K extends KeyGetter<T>>(
    k: K,
    ...args: K extends
      | SimpleKeyGetter<boolean>
      | SimpleKeyGetter<true>
      | SimpleKeyGetter<false>
      ? [WhereMakerOp<T>?, T?]
      : [WhereMakerOp<T>, T]
  ) => WhereNextMaker
  done: string
}

const whereNextMaker$ =
  (pname: string) =>
  (last: string): WhereNextMaker => ({
    "||": <T, K extends KeyGetter<T>>(
      k: K,
      ...args: K extends
        | SimpleKeyGetter<boolean>
        | SimpleKeyGetter<true>
        | SimpleKeyGetter<false>
        ? [WhereMakerOp<T>?, T?]
        : [WhereMakerOp<T>, T]
    ) =>
      whereNextMaker$(pname)(
        `${last} || ${
          whereMaker$(pname)(k, args[0] as any, args[1] as any).done
        }`,
      ),
    "&&": <T, K extends KeyGetter<T>>(
      k: K,
      ...args: K extends
        | SimpleKeyGetter<boolean>
        | SimpleKeyGetter<true>
        | SimpleKeyGetter<false>
        ? [WhereMakerOp<T>?, T?]
        : [WhereMakerOp<T>, T]
    ) =>
      whereNextMaker$(pname)(
        `${last} && ${
          whereMaker$(pname)(k, args[0] as any, args[1] as any).done
        }`,
      ),
    done: `${pname} => ${last}`,
  })

const whereMaker$ =
  (pname: string): WhereMaker =>
  <T>(k: KeyGetter<T> | boolean, op?: WhereMakerOp<T>, val?: T) => {
    if (typeof k == "boolean") {
      return whereNextMaker$(pname)(`${k}`)
    } else if (
      typeof val == "bigint" ||
      typeof val == "boolean" ||
      typeof val == "number"
    ) {
      return whereNextMaker$(pname)(`${k[KeyGetterTag]} ${op} ${val}`)
    } else {
      return op
        ? whereNextMaker$(pname)(`${k[KeyGetterTag]} ${op} \"${val}\"`)
        : whereNextMaker$(pname)(`${k[KeyGetterTag]}`)
    }
  }

type Filter$<T> = {
  Where: (f: (k: KeyGetter<T>, $: WhereMaker) => WhereNextMaker) => Filter$<T>
  Fuzzy: <K>(
    f: (k: SimpleKeyGetter<T>) => SimpleKeyGetter<K>,
    val: string,
  ) => Filter$<T>
  OrderBy: <K>(f: (k: SimpleKeyGetter<T>) => SimpleKeyGetter<K>) => Filter$<T>
  OrderByDesc: <K>(
    f: (k: SimpleKeyGetter<T>) => SimpleKeyGetter<K>,
  ) => Filter$<T>
  IfNotEmpty: <X>(
    val: X | null | undefined,
    f: (val: X, self: Filter$<T>) => Filter$<T>,
  ) => Filter$<T>
  Done: (page?: DBPage) => DBFilter$
}

const filterOp = <A,B extends ZodTypeDef ,C>(
  t: z.ZodType<A,B,C>,
): z.ZodType<Exclude<A, null | undefined>> => {
  if (isZodEmptyAble(t)) {
    return t.unwrap()
  } else {
    return t as z.ZodType<Exclude<A, null | undefined>>
  }
}

export const filter$ =
  <A,B extends ZodTypeDef ,C>(ti: z.ZodType<A,B,C>) =>
  (last: DBFilter$): Filter$<A> => {
    const t = filterOp(ti)
    return {
      Where: (f) => {
        const thisWhere = f(
          keyGetter(t)(0)(last.Pname),
          whereMaker$(last.Pname),
        ).done
        const newWhere = last.Where ? [...last.Where, thisWhere] : [thisWhere]
        return filter$<A,B,C>(t as z.ZodType<A,B,C>)({
          ...last,
          Where: newWhere,
        })
      },
      Fuzzy: (f, val) => {
        const thisFuzzy: FuzzyMap = {
          Key: `${last.Pname} => ${
            f(simpleKeyGetter(t)(0)(last.Pname))[KeyGetterTag]
          }`,
          Value: val,
        }
        const newFuzzy = last.Fuzzy ? [...last.Fuzzy, thisFuzzy] : [thisFuzzy]
        return filter$<A,B,C>(t as z.ZodType<A,B,C>)({
          ...last,
          Fuzzy: newFuzzy,
        })
      },
      OrderBy: (f) => {
        const thisOrder = f(simpleKeyGetter(t)(0)(last.Pname))[KeyGetterTag]

        const newOrder: string[] = last.OrderBy
          ? [...last.OrderBy, `${last.Pname} => ${thisOrder}`]
          : [`${last.Pname} => ${thisOrder}`]
        return filter$<A,B,C>(t as z.ZodType<A,B,C>)({
          ...last,
          OrderBy: newOrder,
        })
      },
      OrderByDesc: (f) => {
        const thisOrder = f(simpleKeyGetter(t)(0)(last.Pname))[KeyGetterTag]
        const newOrder = last.OrderBy
          ? [...last.OrderBy, `${last.Pname} => ${thisOrder} desc`]
          : [`${last.Pname} => ${thisOrder} desc`]
        return filter$<A,B,C>(t as z.ZodType<A,B,C>)({
          ...last,
          OrderBy: newOrder,
        })
      },
      IfNotEmpty: (b, f) => {
        const self = filter$<A,B,C>(t as z.ZodType<A,B,C>)(last)
        if (b) {
          return filter$<A,B,C>(t as z.ZodType<A,B,C>)(f(b, self).Done(undefined))
        } else {
          return self
        }
      },
      Done: (page) =>
        page
          ? {
              ...last,
              Page: page,
            }
          : last,
    }
  }

export const filter = <A, B extends ZodTypeDef, C>(
  t: z.ZodType<A,B,C> ,
  pname?: string,
) => filter$<A,B,C>(t)({ Pname: pname ? pname : "v" })
