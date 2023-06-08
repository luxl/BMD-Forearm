namespace Storage.Apis.LocalStorage

open Microsoft.Extensions.Configuration
open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.DB
open Storage
open Storage.IStorage
open Storage.LocalStorage
open System.IO
open HQLHttpLibrary.Parser
open Microsoft.AspNetCore.Http
open System
open Blob
open Microsoft.AspNetCore.Builder

module LocalStorage =
    let registerLocalStorageEndpoints (parentPath : string,app: WebApplication) =
        let blobEnds = Blob.registerBlobEndpoints
        let imgEnds : RouteLeaf list = []
        
        blobEnds
        |> List.append imgEnds
        |> choose "local-storage"
        |> choose parentPath
        |> applyRoutes <| app
