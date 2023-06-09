module HQLHttpLibrary.Parser

open FSharpPlus
open System
open Newtonsoft.Json
open Newtonsoft.Json.Linq



type Parser<'a, 'b> = 'a -> 'b option

let json: Parser<string, JToken> =
    fun s ->
        try
            Some(JToken.Parse(s))
        with
        | _ -> None


let enum<'enum when 'enum :> Enum and 'enum : (new : unit -> 'enum) and 'enum : struct> : Parser<string, 'enum> =
    fun s ->
        try
            Some(Enum.Parse<'enum>(s))
        with
        | e -> 
            None

let lift<'a, 'b> (x: Option<'a>) : Parser<'b, 'a> = fun _ -> x

let empty<'a, 'b> () : Parser<'a, 'b> = lift None

let constant<'a, 'b> (x: 'b) : Parser<'a, 'b> = lift (Some x)

let identity<'a> () : Parser<'a, 'a> = Some

let compose<'a, 'b, 'c> (first: Parser<'a, 'b>) (second: Parser<'b, 'c>) : Parser<'a, 'c> =
    fun a -> first a |> Option.bind second

let (>>>) = compose

let bind<'a, 'b, 'c> (f: 'a -> Parser<'c, 'b>) (fa: Parser<'c, 'a>) : Parser<'c, 'b> =
    fun c -> fa c |> Option.bind (fun a -> (f a) c)

let integer: Parser<string, int> = tryParse
let doubleValue: Parser<string, double> = tryParse

let integer64: Parser<string, int64> = tryParse

let guid: Parser<string, Guid> = tryParse

let bigint: Parser<string, bigint> = tryParse

let jsonStrToObj<'a> : Parser<string, 'a> =
    fun s ->
        try
            Some(JsonConvert.DeserializeObject<'a>(s))
        with
        | _ -> None

let dateTimeOffset: Parser<string, DateTimeOffset> =
    fun s ->
        match (DateTimeOffset.TryParse(s)) with
        | true, _ -> Some(DateTimeOffset.Parse(s))
        | false, _ -> None

let fromJToken: Parser<JToken option, string> = Option.map (fun jt -> jt.ToString())

let isValid<'a, 'b> (parser: Parser<'a, 'b>) (a: 'a) : bool = parser a |> Option.isSome

let string = identity<string> ()

let ofType<'a> () : Parser<obj, 'a> =
    fun x ->
        match x with
        | :? 'a as a -> Some a
        | _ -> None

let head<'a, 'b> (p: Parser<'a, 'b seq>) : Parser<'a, 'b> = bind (tryHead >> lift) p
let multiple<'a, 'b> (p: Parser<'a, 'b>) : Parser<'a seq, 'b seq> = fun xs -> xs |> Seq.map p |> sequence
let firstOf<'a, 'b> (p: Parser<'a, 'b>) : Parser<'a seq, 'b> = head (identity ()) >>> p
