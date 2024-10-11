namespace Storage.Apis.LocalStorage

open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open VFCore.Restful.DbHelpers
open VFCore.Restful.RestfulOperators
open Storage.IStorage
open Storage.LocalStorage
open Common


module Disk =
    let getDiskInfo =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            return Results.Ok(localStorage.Storage.Disk.Info())
        }

    type DiskApi<'a when 'a :> IEndpointRouteBuilder > = {
        GetDiskInfo : UrlBuilder<'a>
    }

    let registerDiskEndpoints<'a when 'a :> IEndpointRouteBuilder> : DiskApi<'a> = 
        let endpoints = {
            GetDiskInfo =
                fun app -> 
                    get |> urlHandler "/" getDiskInfo app 
                    |> withName "getDiskInfo"
                    |> produces<Disk.Info> StatusCodes.Status200OK
        }

        endpoints