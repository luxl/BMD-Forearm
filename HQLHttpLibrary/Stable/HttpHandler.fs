module HQLHttpLibrary.HttpHandler

open System
open System.IO
open System.Net.Http
open System.Threading
open System.Threading.Tasks
open System.Linq
open System.Reactive.Linq
open System.Reactive.Threading.Tasks
open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open Microsoft.Extensions.Configuration
open Microsoft.Extensions.DependencyInjection
open Microsoft.FSharp.Control
open HQLHttpLibrary.Prelude
open Microsoft.Extensions.Primitives
open HQLRxLibrary

type HttpHandlerInjection =
    { 
        HttpContext: HttpContext
        ServiceProvider: IServiceProvider
        CancellationToken: CancellationToken
        Configuration: IConfiguration 
    }

module HandlerResult =

    type HandlerResult<'a> =
        | Pure of 'a
        | Finished of IResult

    let toResult (res: HandlerResult<IResult>) : IResult =
        match res with
        | Pure v -> v
        | Finished v -> v

    let result = Pure
    let finished r = Finished r

    let bind f r =
        match r with
        | Pure a -> f a
        | Finished x -> Finished x

    let map f = bind (f >> result)

type HttpHandler<'a> = HttpHandlerInjection -> IObservable<HandlerResult.HandlerResult<'a>>


let bind (f: 'a -> HttpHandler<'b>) (h: HttpHandler<'a>) : HttpHandler<'b> =
    (fun inj ->
        (h inj)
            .SelectMany(fun r ->
                match r with
                | HandlerResult.Pure a -> (f a) inj
                | HandlerResult.Finished ir -> Observable.Return(HandlerResult.Finished ir)))

let result<'a> (x: 'a) : HttpHandler<'a> =
    fun _ -> (Observable.Return(HandlerResult.result x))

let map (f: 'a -> 'b) (h: HttpHandler<'a>) : HttpHandler<'b> =
    (fun inj -> (h inj).Select(HandlerResult.map f))

let liftObservable<'a> (x: IObservable<'a>) : HttpHandler<'a> = const' (x.Select(HandlerResult.result))

let join (h: HttpHandler<HttpHandler<'a>>) = bind id h

//------------------------------------------------------------------------------------------------------------------

type HttpHandlerCE() =
    //member _.Zero() : HttpHandler<unit> = result ()
    member _.Return<'a>(x: 'a) : HttpHandler<'a> = result x
    member _.ReturnFrom<'a>(x: HttpHandler<'a>) : HttpHandler<'a> = x
    member _.Bind<'a, 'b>(fa: HttpHandler<'a>, f: 'a -> HttpHandler<'b>) = bind f fa

    member _.Using<'a, 'b when 'a :> IDisposable>(fa: unit -> 'a, f: 'a -> HttpHandler<'b>) : HttpHandler<'b> =
        (fun inj -> Observable.Using((fun _ -> fa ()), (fun a -> (f a) inj)))

//------------------------------------------------------------------------------------------------------------------

let handler = HttpHandlerCE()

let beLazyDisposeHandler (dis: HttpHandler<#IDisposable>) : HttpHandler<unit -> #IDisposable> =
    bind (fun dis -> result (fun () -> dis)) dis

let finished<'a> (r: IResult) : HttpHandler<'a> =
    Observable.Return(HandlerResult.Finished r)
    |> const'

let guard (test: bool) (r: unit -> IResult) : HttpHandler<unit> =
    if not test then
        finished (r ())
    else
        result ()

let injections: HttpHandler<HttpHandlerInjection> =
    fun inj -> Observable.Return(HandlerResult.result inj)
    
//***
let catch<'a> (r: unit -> IResult) (h: HttpHandler<'a>) : HttpHandler<'a> =
    handler {
        let! inj = injections

        let caught =
            h
            |> fun h -> h inj
            |> fun o -> o.Catch(finished (r ()) inj)

        return! (caught |> const')
    }
    
//***
let tryDoOption<'a, 'b> (h: HttpHandler<'a option>) (f: 'a -> HttpHandler<'b option>) : HttpHandler<'b option> =
    handler {
        let! op = h

        match op with
        | None -> return None
        | Some a -> return! (f a)
    }

let context: HttpHandler<HttpContext> =
    injections |> map (fun x -> x.HttpContext)

let service: HttpHandler<IServiceProvider> =
    injections |> map (fun x -> x.ServiceProvider)

let cancellationToken: HttpHandler<CancellationToken> =
    injections |> map (fun x -> x.CancellationToken)

let configuration: HttpHandler<IConfiguration> =
    injections |> map (fun x -> x.Configuration)

let request = context |> map (fun x -> x.Request)

let linker =
    service
    |> map (fun x -> x.GetRequiredService<LinkGenerator>())

let httpClientFactory =
    service
    |> map (fun x -> x.GetRequiredService<IHttpClientFactory>())

let httpClient =
    httpClientFactory
    |> map (fun x -> x.CreateClient())

let contentLength =
    request
    |> map (fun x -> x.ContentLength |> Option.ofNullable)

let contentType =
    request
    |> map (fun x -> x.ContentType |> Option.ofObj)

let IsMimeMultipartContent =
    contentType
    |> map
        (fun x ->
            match x with
            | Some s -> s.Contains("multipart/form-data")
            | None -> false)

let requestBody = request |> map (fun x -> x.Body)

let requestForm = request |> map (fun x -> x.Form)

let requestFiles = requestForm |> map (fun x -> x.Files)
//***
let requestSingleFile =
    requestFiles
    |> map
        (fun x ->
            match x.Count with
            | 0 -> finished (Results.BadRequest("There is no file"))
            | 1 -> result (x.Single())
            | n -> finished (Results.BadRequest($"There are {n} file instead of 1")))
    |> join

let using<'dis, 'a when 'dis :> IDisposable> (dis: unit -> 'dis) (f: 'dis -> IObservable<'a>) : HttpHandler<'a> =
    liftObservable (Observable.Using((fun () -> dis ()), f))

let fromAsync (f: CancellationToken -> Task<'a>) : HttpHandler<'a> =
    liftObservable (Observable.FromAsync(f))

let fromQuery<'a> (name: string) (parser: Parser.Parser<string seq, 'a>) : HttpHandler<'a option> =
    let sv: Parser.Parser<IQueryCollection, StringValues> =
        (fun q ->
            let succeed, value = q.TryGetValue(name)
            if succeed then (Some value) else None)

    request
    |> map (fun x -> x.Query)
    |> map (Parser.compose sv parser)

let fromRoute<'a> (name: string) (parser: Parser.Parser<string, 'a>) : HttpHandler<'a option> =
    let sv: Parser.Parser<RouteValueDictionary, obj> =
        (fun q ->
            let succeed, value = q.TryGetValue(name)
            if succeed then (Some value) else None)

    request
    |> map (fun x -> x.RouteValues)
    |> map (
        sv
        |> (flip Parser.compose (Parser.ofType<string> ()))
        |> (flip Parser.compose parser)
    )

let fromHeader<'a> (name: string) (parser: Parser.Parser<string seq, 'a>) : HttpHandler<'a option> =
    let sv: Parser.Parser<IHeaderDictionary, StringValues> =
        (fun q ->
            let succeed, value = q.TryGetValue(name)
            if succeed then (Some value) else None)

    request
    |> map (fun x -> x.Headers)
    |> map (Parser.compose sv parser)

let fromBody<'a> (parser: Parser.Parser<Stream, 'a>) : HttpHandler<'a option> = requestBody |> map parser

let required (errorResult: unit -> IResult) (handler: HttpHandler<'a option>) : HttpHandler<'a> =
    handler
    |> bind
        (fun x ->
            match x with
            | Some v -> result v
            | None -> finished (errorResult ()))

let toRequestDelegate (h: HttpHandler<IResult>) =
    Func<HttpContext, IServiceProvider, CancellationToken, IConfiguration, LinkGenerator, Task<IResult>>
        (fun ctx service cancel cfg linkGen ->
            let inj =
                { HttpContext = ctx
                  ServiceProvider = service
                  CancellationToken = cancel
                  Configuration = cfg }

            (h inj)
                .Select(HandlerResult.toResult)
                .ToTask(cancel))

let readJson (s: string) = s |> Parser.json |> result

let toTask (x: IObservable<'a>) : HttpHandler<Task<'a>> = cancellationToken |> map x.ToTask

// TODO: 抽象掉 WebApplication -> unit， 给出endpoint的组合子，类似于route 和 choose 函数

type SingleRouteParam = {
    Handler : HttpHandler<IResult>
    Name : string
}

let get (route: string) (handler: HttpHandler<IResult>) (name: string) (app: WebApplication) : unit =
    app
        .MapGet(route, toRequestDelegate handler)
        .WithName(name)
    |> ignore

let post (route: string) (handler: HttpHandler<IResult>) (name: string) (app: WebApplication) : unit =
    app
        .MapPost(route, toRequestDelegate handler)
        .WithName(name)
    |> ignore

let delete (route: string) (handler: HttpHandler<IResult>) (name: string) (app: WebApplication) : unit =
    app
        .MapDelete(route, toRequestDelegate handler)
        .WithName(name)
    |> ignore


type SingleRouteBuilder = SingleRouteParam -> WebApplication -> unit

type RouteLeaf = {
    Route : string
    Get : SingleRouteParam option
    Post : SingleRouteParam option
    Delete : SingleRouteParam option
}

let ensureStartWithSlash (route : string) =
    if route.StartsWith "/"
    then route
    else "/" + route

let defRouteLeaf (route : string) = 
    {
        Route = route |> ensureStartWithSlash
        Get = None
        Post = None
        Delete = None
    }


let getRouteLeaf rh route= { defRouteLeaf route with Get = Some rh}
let postRouteLeaf rh route = { defRouteLeaf route with Post = Some rh}
let deleteRouteLeaf rh route = { defRouteLeaf route with Delete = Some rh}

let doSomeOrIgnoreNone (f : 'a -> unit) (op : 'a option) =
    match op with
    | Some a -> f a
    | None -> ()

let applyRoute (rl : RouteLeaf) (app : WebApplication) : unit =
    do rl.Get |> doSomeOrIgnoreNone (fun r -> get rl.Route r.Handler r.Name app)
    do rl.Post |> doSomeOrIgnoreNone (fun r -> post rl.Route r.Handler r.Name app)
    do rl.Delete |> doSomeOrIgnoreNone (fun r -> delete rl.Route r.Handler r.Name app)

let applyRoutes (rls : RouteLeaf list) (app : WebApplication) : unit =
    for rl in rls do
        applyRoute rl app

let choose (parentPath : string) (rls : RouteLeaf list) : RouteLeaf list =
    rls
    |> List.map (fun rl -> { rl with Route = (parentPath |> ensureStartWithSlash) + rl.Route} )
