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
open Common
open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Routing
open HQLHttpLibrary.Route

module Blob =
    let getBlobMeta =
        handler {
            let! localStorage = localStorage

            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id header into guid"))

            let! meta = 
                fromAsync(fun c -> 
                    (localStorage :> IStorage).Blob.Find.FindBlobMetaOnlyAsync(blobId,Nullable c)
                )

            return Results.Json(meta)
        }

    let getBlobData = 
        handler {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id header into guid"))


            let! stream = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            (localStorage :> IStorage)
                                .Blob
                                .Find
                                .FindBinaryDataOnlyAsync(blobId,Nullable c)                        
                    }
                )

            return Results.Stream(stream)
        }

    let saveBlob =
        handler {
            
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id header into guid"))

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
                            (localStorage.SubTodayDateDirectory() :> IStorage)
                                .Blob
                                .Save
                                .SaveAsync(
                                {
                                    DataStream = body
                                    Blob = {
                                        Id = blobId
                                        BlobType = "Test"
                                        Description = null
                                    }
                                }                                    
                                ,Nullable c)
                    }
                )

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveBlobResult)
        }

    let deleteBlob =
        handler {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id header into guid"))

            let! deleteBlob = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            (localStorage :> IStorage)
                                .Blob
                                .Delete
                                .DeleteByBlobIdAsync(blobId ,Nullable c)                        
                    }
                )

            return Results.Ok()
        }


    type BlobApi<'a when 'a :> IEndpointRouteBuilder> = {
        GetBlobData : RouteReader<'a> // RouteLeaf
        GetBlobMeta : RouteReader<'a>
        SaveBlob : RouteReader<'a>
        DeleteBlob : RouteReader<'a>
    }

    let registerBlobEndpoints<'a when 'a :> IEndpointRouteBuilder> : BlobApi<'a> =            
(*        let getBlobData = 
            getEmptyRouteLeaf {
                Handler = getBlobData
                Name = "getBlobData"
            }

        let getBlobMeta = 
            getEmptyRouteLeaf {
                Handler = getBlobMeta
                Name = "getBlobMeta"
            }

        let blob = { 
            emptyRouteLeaf with
                Post = Some {
                    Handler = saveBlob
                    Name = "saveBlob"
                }
                Delete = Some {
                    Handler = deleteBlob
                    Name = "deleteBlob"
                }
        }
*)
        let endPoints =
            { 
                GetBlobData = 
                    fun app -> 
                        get "/" getBlobData app 
                        |> name "getBlobData" 
                        |> produces<byte[]> StatusCodes.Status206PartialContent null Array.empty
                
                GetBlobMeta =
                    fun app -> 
                        get "/" getBlobMeta app 
                        |> name "getBlobMeta" 
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK null Array.empty
                
                SaveBlob =
                    fun app -> 
                        post "/" saveBlob app 
                        |> name "saveBlob" 
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK null Array.empty

                DeleteBlob = 
                    fun app -> 
                        delete "/" deleteBlob app 
                        |> name "deleteBlob" 
            }
        
        endPoints
