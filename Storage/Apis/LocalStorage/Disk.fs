namespace Storage.Apis.LocalStorage

open System
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open HQLHttpLibrary.DB
open HQLHttpLibrary.Route
open HQLHttpLibrary.Parser
open HQLHttpLibrary.HttpHandler
open Storage.IStorage
open Storage.LocalStorage
open Blob
open Common
open Microsoft.AspNetCore.Builder
open System.Net.Mime
open System.IO

module Disk =
    let getDiskInfo =
        handler {
            let! localStorage = localStorage
            return Results.Ok((localStorage :> IStorage).Disk.Info())
        }

    type DiskApi<'a when 'a :> IEndpointRouteBuilder > = {
        GetDiskInfo : RouteReader<'a>
    }

    let registerDiskEndpoints<'a when 'a :> IEndpointRouteBuilder> : DiskApi<'a> = 
        let endpoints = {
            GetDiskInfo =
                fun app -> 
                    get |> routeHandler "/" getDiskInfo app 
                    |> name "getDiskInfo"
                    |> produces<Disk.Info> StatusCodes.Status200OK
        }

        endpoints