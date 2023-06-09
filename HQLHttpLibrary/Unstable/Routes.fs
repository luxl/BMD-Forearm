module HQLHttpLibrary.Route

open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open HQLHttpLibrary.HttpHandler
open Microsoft.OpenApi.Models

// TODO: 抽象掉 WebApplication -> unit， 给出endpoint的组合子，类似于route 和 choose 函数

let group<'a when 'a :> IEndpointRouteBuilder> (route: string) (app: 'a) : RouteGroupBuilder =
    app.MapGroup(route)

let get<'a when 'a :> IEndpointRouteBuilder> (route: string) (f: System.Delegate) (app: 'a) : RouteHandlerBuilder =
    app
        .MapGet(route, f)

let post<'a when 'a :> IEndpointRouteBuilder> (route: string) (f: System.Delegate) (app: 'a) : RouteHandlerBuilder =
    app
        .MapPost(route, f)

let delete<'a when 'a :> IEndpointRouteBuilder> (route: string) (f: System.Delegate) (app: 'a) : RouteHandlerBuilder =
    app
        .MapDelete(route, f)

let routeHandler<'a when 'a :> IEndpointRouteBuilder> 
    (route: string) 
    (hand : HttpHandler<IResult>) 
    (app: 'a) 
    (f : string -> System.Delegate -> 'a -> RouteHandlerBuilder) =
       toRequestDelegate hand |> f route <| app

let withOpenApi<'a when 'a :> IEndpointConventionBuilder> (routeHandler: 'a) : 'a = routeHandler.WithOpenApi()

let name<'a when 'a :> IEndpointConventionBuilder> (name: string) (routeHandler: 'a) : 'a = routeHandler.WithName(name)

let metadata<'a when 'a :> IEndpointConventionBuilder> (v) (routeHandler: 'a) : 'a = routeHandler.WithMetadata(v)

let tag<'a when 'a :> IEndpointConventionBuilder> (tag: string) (routeHandler: 'a) : 'a = routeHandler.WithTags(tag)

let tags<'a when 'a :> IEndpointConventionBuilder> (tags: string[]) (routeHandler: 'a) : 'a = routeHandler.WithTags(tags)

let producesEx<'a> 
    (statusCode : int) 
    (contentType : string)
    (additionalContentType : string array) 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        routeHandler.Produces<'a>(statusCode,contentType,additionalContentType)

let produces<'a> 
    (statusCode : int) 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        producesEx<'a> statusCode null Array.empty routeHandler

//Not work
(*let parameter (param : OpenApiParameter) (routeHandler: RouteHandlerBuilder) : RouteHandlerBuilder = 
    routeHandler.WithOpenApi(fun o ->
        o.Parameters.Add(param)
        o
    )
*)
let acceptsEx<'a> 
    (contentType : string)
    (additionalContentType : string array) 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        routeHandler.Accepts<'a>(contentType,additionalContentType)

let accepts<'a> 
    contentType
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        acceptsEx<'a> contentType Array.empty routeHandler

let optionalAcceptsEx<'a> 
    (contentType : string)
    (additionalContentType : string array) 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        routeHandler.Accepts<'a>(true,contentType,additionalContentType)

let optionalAccepts<'a> 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        optionalAcceptsEx<'a> (typedefof<'a>.ToString()) Array.empty routeHandler

let ensureStartWithSlash (route : string) =
    if route.StartsWith "/"
    then route
    else "/" + route

let concatRoute (route1 : string) (route2 : string) = 
    route1 + ensureStartWithSlash route2

type RouteReader<'a when 'a :> IEndpointRouteBuilder> = 'a -> RouteHandlerBuilder

type RouteReaders<'a when 'a :> IEndpointRouteBuilder> = 'a -> RouteHandlerBuilder list

let changeEnv (ma : 'a -> 'b) (f : 'a -> 'a) : 'a -> 'b = 
    fun a -> ma <| f a

let (<~) = changeEnv

let groupLists<'a when 'a :> IEndpointRouteBuilder> (route: string) (rls: RouteReaders<#IEndpointRouteBuilder> list) : RouteReaders<'a> =
    fun a -> 
        let groupA = (group route a)
        rls
        |> List.fold (fun last curr -> last |> List.append <| curr groupA) []

let (>=>) = groupLists

let route<'a when 'a :> IEndpointRouteBuilder> (rr : RouteReader<'a>) : RouteReaders<'a> = 
    fun a -> [rr a]

let applyRoutes<'a when 'a :> IEndpointRouteBuilder> (rls : RouteReaders<'a>) (app : 'a) : unit =
    for rl in rls app do
        rl |> ignore

module RoutePath =
    let param (typeName : string) (pname: string)  =  $"{{{pname}:{typeName}}}"
    let guid = param "guid"
    let string (typeName : string)= $"{{{typeName}}}"
