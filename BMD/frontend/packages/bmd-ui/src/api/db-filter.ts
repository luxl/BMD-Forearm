import { object, z } from "zod";

type DBPage = {
  PageSize: number
  PageIndex: number
}

type FuzzyMap<A> = {
  Key: keyof A
  Value: string
}

export const dBFilterSchema = z.object({
  Where: z.array(z.string()).nullable().optional(),
  Fuzzy: z.array(z.object({ Key: z.string(), Value: z.string() })).nullable().optional(),
  OrderBy: z.array(z.string()).nullable().optional(),
  Page: z.object({
    PageSize: z.number(),
    PageIndex: z.number()
  }).nullable().optional(),
})
export type dBFilter = z.infer<typeof dBFilterSchema>
type DBFilter<A> = {
  Where?: string[]
  Fuzzy?: FuzzyMap<A>[]
  OrderBy?: string[]
  Page?: DBPage
}

type WhereNextBuilder<T> = {
  "||": (a: WhereNextBuilder<T>) => WhereNextBuilder<T>
  "&&": (a: WhereNextBuilder<T>) => WhereNextBuilder<T>

  done: string
}

type WhereBuilderMaker<T,> = <A extends keyof T>(a: A | boolean, op?: WhereBuilderOperations, b?: T[A]) => WhereNextBuilder<T>

const AsParam = <A,>(a: A) => {
  const t = typeof (a)
  if (t == "string" || t == "object" || t == "symbol" || t == "function") {
    return `"${a}"`
  }
  else {
    return `${a}`
  }

}

type WhereBuilderOperations = ">" | ">=" | "==" | "<" | "<=" | "!="

const whereBuilder$ = <T,>(): WhereBuilderMaker<T> => <A extends keyof T>(a: A | boolean, op?: WhereBuilderOperations, b?: T[A]): WhereNextBuilder<T> => {
  if (typeof (a) == "boolean") {
    return whereNextBuilder$(`${a}`)
  }
  else {
    return whereNextBuilder$(`${a.toString()} ${op} ${AsParam(b)}`)
  }
}


// const whereBuilder$ = <T,> (last : string) : WhereBuilderMaker<T> => <A extends keyof T>(a : A) : WhereBuilder<T,A> => ({
//   ">" : (b : T[A]) => whereNextBuilder$(`${last} ${a.toString()} > ${AsParam(b)}`),
//   ">=" : (b : T[A]) => whereNextBuilder$(`${last} ${a.toString()} >= ${AsParam(b)}`),

//   "<" : (b : T[A]) => whereNextBuilder$(`${last} ${a.toString()} < ${AsParam(b)}`),
//   "<=" : (b : T[A]) => whereNextBuilder$(`${last} ${a.toString()} <= ${AsParam(b)}`),

//   "==" : (b : T[A]) => whereNextBuilder$(`${last} ${a.toString()} == ${AsParam(b)}`),

//   then : last
// })

const whereNextBuilder$ = <T,>(last: string): WhereNextBuilder<T> => ({
  "&&": (a: WhereNextBuilder<T>) => {
    return whereNextBuilder$<T>(`( ${last} ) && ( ${a.done} )`)
  },
  "||": (a: WhereNextBuilder<T>) => {
    return whereNextBuilder$<T>(`( ${last} ) || ( ${a.done} )`)
  },

  done: last
})

const whereBuilder = <T,>() => whereBuilder$<T>()
type FilterBulder<A> = {
  Where: (f: (builder: WhereBuilderMaker<A>) => WhereNextBuilder<A>) => FilterBulder<A>
  Fuzzy: (key: keyof A) => (val: string) => FilterBulder<A>
  OrderBy: (key: keyof A) => FilterBulder<A>
  OrderByDesc: (key: keyof A) => FilterBulder<A>
  Done: (page?: DBPage) => DBFilter<A>
}

const filterBulder$ = <A,>(last: DBFilter<A>): FilterBulder<A> => ({
  Where: f => {
    const newWhere = last.Where ? [...last.Where, f(whereBuilder()).done] : [f(whereBuilder()).done]
    return filterBulder$<A>({
      ...last,
      Where: newWhere
    })
  },
  Fuzzy: key => val => {
    const newFuzzy = last.Fuzzy ? [...last.Fuzzy, { Key: key, Value: val }] : [{ Key: key, Value: val }]
    return filterBulder$<A>({
      ...last,
      Fuzzy: newFuzzy
    })
  },
  OrderBy: key => {
    const newOrder: string[] = last.OrderBy ? [...last.OrderBy, key.toString()] : [key.toString()]
    return filterBulder$<A>({
      ...last,
      OrderBy: newOrder
    })
  },
  OrderByDesc: key => {
    const newOrder = last.OrderBy ? [...last.OrderBy, `${key.toString()} desc`] : [`${key.toString()} desc`]
    return filterBulder$<A>({
      ...last,
      OrderBy: newOrder
    })
  },
  Done: page => page ? ({
    ...last,
    Page: page
  }) : last
})

export const filterBulder = <A,>() => filterBulder$<A>({})


// filterBulder<Patient>()
// // .Where(p => {
// //   const greater = birthG ? p("Birthday",">=",birthG) : p(true)
// //   const lower = birthL ? p("Birthday","<=",birthL) : p(true)
// //   return greater['&&'](lower)
// // })
// .Where(p => birthG ? p("Birthday", ">=", birthG) : p(true))
// .Where(p => birthL ? p("Birthday", "<=", birthL) : p(true))
// .Where(p => ids ? p("Id", "==", ids) : p(true))
// .Fuzzy("Name")("里")
// .OrderBy("Address")
// .OrderByDesc("Birthday")
// .Done({
//   PageSize: 10,
//   PageIndex: 3
// })


// console.log("posturl")
// console.log(JSON.stringify(test2))
