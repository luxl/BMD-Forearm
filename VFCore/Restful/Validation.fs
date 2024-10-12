module VFCore.Restful.Validation

open System
open System.Text.Json
open FSharpPlus

type Validation<'Ta, 'Tb> = 'Ta -> 'Tb option

let lift<'T1, 'T2> (x: Option<'T1>) : Validation<'T2, 'T1> = fun _ -> x
    
let empty<'T1, 'T2> () : Validation<'T1, 'T2> = lift None

let constant<'T1, 'T2> (x: 'T2) : Validation<'T1, 'T2> = lift (Some x)

let identity<'T> () : Validation<'T, 'T> = Some

let compose<'T1, 'T2, 'T3> (first: Validation<'T1, 'T2>) (second: Validation<'T2, 'T3>) : Validation<'T1, 'T3> =
    fun a -> first a |> Option.bind second

let bind<'T1, 'T2, 'T3> (f: 'T1 -> Validation<'T3, 'T2>) (fa: Validation<'T3, 'T1>) : Validation<'T3, 'T2> =
    fun c -> fa c |> Option.bind (fun a -> (f a) c)
let toInteger: Validation<string, int> = tryParse
let toDouble: Validation<string, double> = tryParse
let toGuid: Validation<string, Guid> = tryParse
let toObjFromJson<'T> : Validation<string, 'T> =
    fun s ->
        try
            Some(JsonSerializer.Deserialize<'T>(s))
        with
        | _ -> None

let isThisType<'T> () : Validation<obj, 'T> =
    fun o ->
        match o with
        | :? 'T as t -> Some t
        | _ -> None

let toEnum<'T when 'T :> Enum and 'T: (new : unit -> 'T) and 'T: struct> : Validation<string, 'T> = 
    fun s ->
        try
            Some(Enum.Parse<'T>(s))
        with
        | _ -> None

let toJsonToken: Validation<string, JsonTokenType> = 
    fun s ->
        try
            Some(JsonTokenType.Parse(s))
        with
        | _ -> None

let toType<'T> () : Validation<obj, 'T> =
    fun x ->
        match x with
        | :? 'T as t -> Some t
        | _ -> None
        
