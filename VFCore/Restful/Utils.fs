module VFCore.Restful.Utils

open Microsoft.AspNetCore.Http

let inline identity x = fun _ -> x
let inline flip f a b = f b a

type RestfulResult<'T> =
    | Pure of 'T
    | Finished of IResult
    
let result = Pure
let finished r = Finished r
let bind fc r =
    match r with
    | Pure x -> fc x
    | Finished x -> Finished x
    
let map f = bind (f >> result)
let toResult (r: RestfulResult<IResult>): IResult =
    match r with
    | Pure v -> v
    | Finished v -> v
    
let throwExp<'T> (e : exn) =
    raise e
    obj() :?> 'T
    
let urlParam (typeName: string) (paramName: string) = $"{{{paramName}:{typeName}}}"
let guidParam = urlParam "guid"
let intParam = urlParam "int"
let stringParam = urlParam "string"