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
open System.Net.Mime
open DataModel.Types

module Blob =
    let getBlobMeta =
        handler {
            let! localStorage = localStorage

            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! meta = 
                fromAsync(fun c -> 
                    localStorage.Storage.Blob.Find.FindBlobMetaOnlyAsync(blobId,Nullable c)
                )
                |> catch (fun () -> Results.NotFound())

            return Results.Json(meta)
        }

    let getBlobData = 
        handler {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id into guid"))


            let! stream = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage
                                .Storage
                                .Blob
                                .Find
                                .FindBinaryDataOnlyAsync(blobId,Nullable c)                        
                    }
                )
                |> catch (fun () -> Results.NotFound())

            return Results.Stream(stream)
        }

    let saveBlob =
        handler {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! cl =
                contentLength
                |> required (fun () -> Results.BadRequest("Content-Length is required"))

            let! ct =
                contentType
                |> required (fun () -> Results.BadRequest("Content-Type is required"))      
                
            let! body = requestBody

            let! db = databaseConnection

            use! transaction = fromAsync(fun c -> task {
                    let! trans = db.BeginTransactionAsync(c)
                    return fun () -> trans
                })

            let! saveBlobResult = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage.SubTodayDateDirectory()
                                .Storage
                                .Blob
                                .Save
                                .SaveAsync(
                                {
                                    DataStream = body
                                    Blob = {
                                        Id = blobId
                                        BlobType = Blob.BlobType.Unknown
                                        Description = null
                                    }
                                }                                    
                                ,Nullable c)
                    }
                )
                |> catch (fun () -> Results.Problem("cannot save blob"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveBlobResult)
        }

    let deleteBlob =
        handler {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! deleteBlob = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage
                                .Storage
                                .Blob
                                .Delete
                                .DeleteByBlobIdAsync(blobId ,Nullable c)                        
                    }
                )
                |> catch (fun () -> Results.Problem("cannot delete blob"))

            return Results.Ok()
        }


    type BlobApi<'a when 'a :> IEndpointRouteBuilder > = {
        GetBlobData : RouteReader<'a> // RouteLeaf
        GetBlobMeta : RouteReader<'a>
        SaveBlob : RouteReader<'a>
        DeleteBlob : RouteReader<'a>
    }

    let registerBlobEndpoints<'a when 'a :> IEndpointRouteBuilder> : BlobApi<'a> =            
        let endPoints =
            { 
                GetBlobData = 
                    fun app -> 
                        get |> routeHandler "/" getBlobData app 
                        |> name "getBlobData"
                        |> produces<byte[]> StatusCodes.Status206PartialContent
                
                GetBlobMeta =
                    fun app -> 
                        get |> routeHandler "/" getBlobMeta app 
                        |> name "getBlobMeta" 
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK
                
                SaveBlob =
                    fun app -> 
                        post |> routeHandler "/" saveBlob app 
                        |> name "saveBlob"
                        //|> accepts<Blob.BlobMeta> MediaTypeNames.Application.Json
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK

                DeleteBlob = 
                    fun app -> 
                        delete |> routeHandler "/" deleteBlob app 
                        |> name "deleteBlob" 
            }
        
        endPoints
