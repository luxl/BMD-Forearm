module HQLHttpLibrary.Route

open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open HQLHttpLibrary.HttpHandler

// TODO: 抽象掉 WebApplication -> unit， 给出endpoint的组合子，类似于route 和 choose 函数

let group<'a when 'a :> IEndpointRouteBuilder> (route: string) (app: 'a) : RouteGroupBuilder =
    app.MapGroup(route)

let get<'a when 'a :> IEndpointRouteBuilder> (route: string) (handler: HttpHandler<IResult>) (app: 'a) : RouteHandlerBuilder =
    app
        .MapGet(route, toRequestDelegate handler)

let post<'a when 'a :> IEndpointRouteBuilder> (route: string) (handler: HttpHandler<IResult>) (app: 'a) : RouteHandlerBuilder =
    app
        .MapPost(route, toRequestDelegate handler)

let delete<'a when 'a :> IEndpointRouteBuilder> (route: string) (handler: HttpHandler<IResult>) (app: 'a) : RouteHandlerBuilder =
    app
        .MapDelete(route, toRequestDelegate handler)

let withOpenApi<'a when 'a :> IEndpointConventionBuilder> (routeHandler: 'a) : 'a = routeHandler.WithOpenApi()

let name<'a when 'a :> IEndpointConventionBuilder> (name: string) (routeHandler: 'a) : 'a = routeHandler.WithName(name)

let tag<'a when 'a :> IEndpointConventionBuilder> (tag: string) (routeHandler: 'a) : 'a = routeHandler.WithTags(tag)

let tags<'a when 'a :> IEndpointConventionBuilder> (tags: string[]) (routeHandler: 'a) : 'a = routeHandler.WithTags(tags)

let produces<'a> 
    (statusCode : int) 
    (contentType : string)
    (additionalContentType : string array) 
    (routeHandler: RouteHandlerBuilder)
    : RouteHandlerBuilder = 
        routeHandler.Produces<'a>(statusCode,contentType,additionalContentType)

let ensureStartWithSlash (route : string) =
    if route.StartsWith "/"
    then route
    else "/" + route

let concatRoute (route1 : string) (route2 : string) = 
    route1 + ensureStartWithSlash route2

type RouteReader<'a when 'a :> IEndpointRouteBuilder> = 'a -> RouteHandlerBuilder

type RouteReaders<'a when 'a :> IEndpointRouteBuilder> = 'a -> RouteHandlerBuilder list

let groupLists<'a when 'a :> IEndpointRouteBuilder> (route: string) (rls: RouteReaders<IEndpointRouteBuilder> list) : RouteReaders<'a> =
    fun a -> 
        let groupA = (group route a) :> IEndpointRouteBuilder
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
