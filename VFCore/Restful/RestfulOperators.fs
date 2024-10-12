module VFCore.Restful.RestfulOperators

open System
open System.Linq
open System.Reactive.Linq
open System.Threading
open System.Threading.Tasks
open System.Reactive.Threading.Tasks
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open Microsoft.AspNetCore.Builder
open Microsoft.Extensions.Configuration
open Microsoft.Extensions.DependencyInjection
open VFCore.Restful.Utils

type RestfulContextInfo = {
    HttpContext : HttpContext
    ServiceProvider : IServiceProvider
    Configuration : IConfiguration
    CancellationToken : CancellationToken
}

type RestfulHandler<'a> = RestfulContextInfo -> IObservable<RestfulResult<'a>>

let bind (fc: 'a -> RestfulHandler<'b>) (handler: RestfulHandler<'a>) : RestfulHandler<'b> =
    (fun body ->
        (handler body)
            .SelectMany(fun r ->
                match r with
                | Utils.Pure a -> (fc a) body
                | Utils.Finished ir -> Observable.Return(Utils.Finished ir)))

let result<'T> (x: 'T) : RestfulHandler<'T> = fun _ -> Observable.Return(Utils.result x)
let map (f: 'T1 -> 'T2) (h: RestfulHandler<'T1>) : RestfulHandler<'T2> = (fun inj -> (h inj).Select(Utils.map f))
let liftObservable<'a> (x: IObservable<'a>) : RestfulHandler<'a> = Utils.identity (x.Select(Utils.result))
let join (h: RestfulHandler<RestfulHandler<'a>>) = bind id h

let finished<'T> (r: IResult) : RestfulHandler<'T> =
    Observable.Return(Utils.Finished r)
    |> identity

let bodyObservable: RestfulHandler<RestfulContextInfo> =
    fun body -> Observable.Return(Utils.result body)
    
type RestfulHandlerCE() =
    member _.Return<'a>(x: 'a) : RestfulHandler<'a> = result x
    member _.ReturnFrom<'a>(x: RestfulHandler<'a>) : RestfulHandler<'a> = x
    member _.Bind<'a, 'b>(fa: RestfulHandler<'a>, f: 'a -> RestfulHandler<'b>) = bind f fa
    member _.Using<'a, 'b when 'a :> IDisposable>(fa: unit -> 'a, f: 'a -> RestfulHandler<'b>) : RestfulHandler<'b> =
        (fun body -> Observable.Using((fun _ -> fa ()), (fun a -> (f a) body)))
        
let handleExp<'T> (r: unit -> IResult) (h: RestfulHandler<'T>) : RestfulHandler<'T> =
    RestfulHandlerCE() {
        let! body = bodyObservable
        let exp =
            h
            |> fun h -> h body
            |> _.Catch(finished (r ()) body)
        return! (exp |> identity)
    }

let httpCtx: RestfulHandler<HttpContext> =
    bodyObservable |> map (_.HttpContext)
    
let serviceProvider: RestfulHandler<IServiceProvider> =
    bodyObservable |> map (_.ServiceProvider)
    
let configuration: RestfulHandler<IConfiguration> =
    bodyObservable |> map (_.Configuration)

let cancellationToken: RestfulHandler<CancellationToken> =
    bodyObservable |> map (_.CancellationToken)

let requestCtx: RestfulHandler<HttpRequest> =
    httpCtx |> map (_.Request)

let contentLength =
    requestCtx
    |> map (fun r -> r.ContentLength |> Option.ofNullable)
    
let contentType =
    requestCtx
    |> map (fun r -> r.ContentType |> Option.ofObj)
    
let reqBody = requestCtx |> map (_.Body)

let fromRoute<'T> (para: string) (validator: Validation.Validation<string, 'T>) : RestfulHandler<'T option> =
    let x: Validation.Validation<RouteValueDictionary, obj> =
        (fun y ->
            let ok, v = y.TryGetValue(para)
            if ok then (Some v) else None)
    
    requestCtx
    |> map (_.RouteValues)
    |> map (
        x
        |> (flip Validation.compose (Validation.toType<string> ()))
        |> (flip Validation.compose validator))
    
let toRequestDelegate (h: RestfulHandler<IResult>) =
    Func<HttpContext, IServiceProvider, CancellationToken, IConfiguration, LinkGenerator, Task<IResult>>
        (fun ctx service stopToken config link ->
            let body =
                {
                  HttpContext = ctx
                  ServiceProvider = service
                  CancellationToken = stopToken
                  Configuration = config
                }
                
            (h body).Select(Utils.toResult).ToTask(stopToken))

let usingDisposable<'T1, 'T2 when 'T1 :> IDisposable> (disposable: unit -> 'T1) (f: 'T1 -> IObservable<'T2>) : RestfulHandler<'T2> =
    liftObservable (Observable.Using((fun () -> disposable ()), f))
    
let fromAsync (f: CancellationToken -> Task<'T>) : RestfulHandler<'T> =
    liftObservable (Observable.FromAsync(f))
    
let mustHave (err: unit -> IResult) (h: RestfulHandler<'T option>) : RestfulHandler<'T> =
    h
    |> bind
        (fun x ->
            match x with
            | Some v -> result v
            | None -> finished (err ()))
        
// 以下是一些具体的http方法
type UrlBuilder<'T when 'T :> IEndpointRouteBuilder> = 'T -> RouteHandlerBuilder

type UrlBuilders<'T when 'T :> IEndpointRouteBuilder> = 'T -> RouteHandlerBuilder list

let get<'T when 'T :> IEndpointRouteBuilder> (url: string) (f: System.Delegate) (app: 'T): RouteHandlerBuilder =
    app.MapGet(url, f)

let post<'T when 'T :> IEndpointRouteBuilder> (url: string) (f: System.Delegate) (app: 'T): RouteHandlerBuilder =
    app.MapPost(url, f)

let delete<'T when 'T :> IEndpointRouteBuilder> (url: string) (f: System.Delegate) (app: 'T): RouteHandlerBuilder =
    app.MapDelete(url, f)

let group<'T when 'T :> IEndpointRouteBuilder> (url: string) (app: 'T) : RouteGroupBuilder =
    app.MapGroup(url)

let urlHandler<'T when 'T :> IEndpointRouteBuilder> (url: string) (h: RestfulHandler<IResult>) (app: 'T) (f: string -> System.Delegate -> 'T -> RouteHandlerBuilder) =
    toRequestDelegate h |> f url <| app
    
let withName<'T when 'T :> IEndpointConventionBuilder> (name: string) (h: 'T) : 'T = h.WithName(name)

let withTag<'T when 'T :> IEndpointConventionBuilder> (tag: string) (h: 'T) : 'T = h.WithTags(tag)

let producesExt<'T> (statusCode: int) (contentType: string) (additionalContentType: string array) (h: RouteHandlerBuilder) : RouteHandlerBuilder =
    h.Produces<'T>(statusCode, contentType, additionalContentType)

let produces<'T> (statusCode: int) (h: RouteHandlerBuilder) : RouteHandlerBuilder =
    producesExt<'T> statusCode null Array.empty h
    
let acceptsExt<'T> (contentType: string) (additionalContentType: string array) (h: RouteHandlerBuilder) : RouteHandlerBuilder =
    h.Accepts<'T>(contentType, additionalContentType)

let accepts<'T> contentType (h: RouteHandlerBuilder) : RouteHandlerBuilder =
    acceptsExt<'T> contentType Array.empty h
    
let foldItems<'T when 'T :> IEndpointRouteBuilder> (url: string) (bs: UrlBuilders<#IEndpointRouteBuilder> list): UrlBuilders<'T> =
    fun x ->
        let g1 = (group url x)
        bs
        |> List.fold (fun prev curr -> prev |> List.append <| curr g1) []

let (>->) = foldItems

let flipBase (b : 'T1 -> 'T2) (f : 'T1 -> 'T1) : 'T1 -> 'T2 =
    fun a -> b (f a)
    
let (<--) = flipBase

let withUrl<'T when 'T :> IEndpointRouteBuilder> (ub: UrlBuilder<'T>) : UrlBuilders<'T> =
    fun x -> [ub x]
    
let useRoutes<'T when 'T :> IEndpointRouteBuilder> (bs: UrlBuilders<'T>) (app: 'T) : unit =
    for b in bs app do
        b |> ignore
        
