module HQLHttpLibrary.UploadedFile

open System.IO
open System.Text
open System.Linq
open System.Reactive.Linq
open Microsoft.AspNetCore.Http
open Microsoft.FSharp.Control
open Newtonsoft.Json.Linq
open HQLHttpLibrary.HttpHandler

let readSingleFileFromStream (body: Stream) =
    handler {
        use br =
            fun () -> new StreamReader(body, Encoding.UTF8)

        let! content = fromAsync (br.ReadToEndAsync().WaitAsync)

        return content
    }

let readIFormFile (file: IFormFile) =
    handler {
        let! file =
            fun (target: MemoryStream) ->
                Observable.Return(
                    fromAsync
                        (fun c ->
                            task {
                                do! file.CopyToAsync(target, c)
                                return target.ToArray()
                            })
                )
            |> using (fun () -> new MemoryStream())
            |> join

        return file
    }

let getJsonWithKey key (json: JToken) =
    json
        .OfType<JProperty>()
        .Where(fun jp -> jp.Name = key)

let isJsonContainsKey key (json: JToken) =
     let getJson = (json |> getJsonWithKey key)
     getJson.Any()

let getSingleJsonWithKey key (json: JToken) =

    let getJson = (json |> getJsonWithKey key)
    
    getJson
        .Select(fun jp -> Some jp.Value)
        .SingleOrDefault(None)
    

(*type UploadedFile =
    abstract member upload : IObservable<unit>

let checkFileType (s: string) : bool = fail with "todo"

let parseNix: Parser.Parser<IFormFile, UploadedFile> = fail with ""
let parseScript: Parser.Parser<IFormFile, UploadedFile> = fail with ""
let parseConfigJSOn: Parser.Parser<IFormFile, UploadedFile> = fail with ""
let parsePython: Parser.Parser<IFormFile, UploadedFile> = fail with ""

let updateParser : Parser.Parser<IFormFile, UploadedFile> = parseNix <|> parseScript <|> parseConfigJSOn <|> parsePython

type NixFile =
    UploadedFile
    with
        member this.upload() = fail with "todo"
type BatchFile = UploadedFile

type ConfigFile = UploadedFile

type GeneralFile = UploadedFile*)
