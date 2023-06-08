module HQLHttpLibrary.Routes


open HQLHttpLibrary.HttpHandler
open Microsoft.AspNetCore.Http
 
 
 // route "/" <| int "id" <| "/data"
type RouteType =
    | Get = 0
    | Post = 1
    | Delete = 2

type RouteInjection = RouteType * HttpHandler<IResult> * string 
type Route = RouteInjection * string 
type RouteBuilder = RouteInjection -> Route
                                
let result
    (url : string)
    : RouteBuilder
    =
        fun t ->
            (t,url)

let bind
    (f : string -> RouteBuilder)
    (rb : RouteBuilder)
    : RouteBuilder
    =
        fun t ->
            let _,url = (rb t)
            (f url) t
            
let route
    (s : string)
    (rb : RouteBuilder)
    : RouteBuilder
    =
        fun t ->
            let _,url = (rb t)
            (t,(url + "" + s))

let idRoute
    =
    route
        "/{id: string}"

let numberRoute
    =
    route
        "/{number: int}"
         
let get
    (h: HttpHandler<IResult>)
    (name: string)
    (rb: RouteBuilder)
    = (RouteType.Get,h,name) |> rb
    
let post
    (h: HttpHandler<IResult>)
    (name: string)
    (rb: RouteBuilder)
    = (RouteType.Post,h,name) |> rb
let delete
    (h: HttpHandler<IResult>)
    (name: string)
    (rb: RouteBuilder)
    = (RouteType.Delete,h,name) |> rb

type Routes = Route list


//let choose (routes: Routes list) : Routes = List.concat routes

let getHome = handler {return Results.NoContent()}
let getBlob = handler {return Results.NoContent()}
let postBlob = handler {return Results.NoContent()}

let h = result ""
let u = (route "/scan") <| (numberRoute <| (idRoute <| h))
let z = h |> idRoute |> numberRoute |> (route "/scan")
let homeUrl : RouteBuilder =
     result ""

let x = get getBlob "getBlob" <| ((route "/scan") <| (idRoute <| h))

let blobRoutes =
     [ get getBlob "getBlob" <| ((route "/scan") <| (idRoute <| h))
        //             get "/{id: int}" getBlobById
       post postBlob "postBlob" <| ((route "/scan") <| (idRoute <| h)) ]


