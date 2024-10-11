module VFCore.Restful.FileHelpers

open System.IO
open System.Text
open VFCore.Restful.RestfulOperators

let readFile (s: Stream) =
    RestfulHandlerCE() {
        use reader = fun () -> new StreamReader(s, Encoding.UTF8)
        let! body = fromAsync (reader.ReadToEndAsync().WaitAsync)
        return body
    }