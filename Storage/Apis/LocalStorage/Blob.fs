namespace Storage.Apis.LocalStorage

open System
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open VFCore.Restful.Validation
open VFCore.Restful.DbHelpers
open VFCore.Restful.RestfulOperators
open Storage.IStorage
open Storage.LocalStorage
open Blob
open Common
open System.Net.Mime
open DataModel.Types

module Blob =
    let getBlobMeta =
        RestfulHandlerCE() {
            let! localStorage = localStorage

            let! blobId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! meta = 
                fromAsync(fun c -> 
                    localStorage.Storage.Blob.Find.FindBlobMetaOnlyAsync(blobId,Nullable c)
                )
                |> handleExp (fun () -> Results.NotFound())

            return Results.Json(meta)
        }

    let getBlobData = 
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse blob id into guid"))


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
                |> handleExp (fun () -> Results.NotFound())

            return Results.Stream(stream)
        }

    let saveBlob =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! cl =
                contentLength
                |> mustHave (fun () -> Results.BadRequest("Content-Length is required"))

            let! ct =
                contentType
                |> mustHave (fun () -> Results.BadRequest("Content-Type is required"))      
                
            let! body = reqBody

            let! db = dbConnection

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
                |> handleExp (fun () -> Results.Problem("cannot save blob"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveBlobResult)
        }

    let deleteBlob =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! blobId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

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
                |> handleExp (fun () -> Results.Problem("cannot delete blob"))

            return Results.Ok()
        }


    type BlobApi<'a when 'a :> IEndpointRouteBuilder > = {
        GetBlobData : UrlBuilder<'a> // RouteLeaf
        GetBlobMeta : UrlBuilder<'a>
        SaveBlob : UrlBuilder<'a>
        DeleteBlob : UrlBuilder<'a>
    }

    let registerBlobEndpoints<'a when 'a :> IEndpointRouteBuilder> : BlobApi<'a> =            
        let endPoints =
            { 
                GetBlobData = 
                    fun app -> 
                        get |> urlHandler "/" getBlobData app 
                        |> withName "getBlobData"
                        |> produces<byte[]> StatusCodes.Status206PartialContent
                
                GetBlobMeta =
                    fun app -> 
                        get |> urlHandler "/" getBlobMeta app 
                        |> withName "getBlobMeta" 
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK
                
                SaveBlob =
                    fun app -> 
                        post |> urlHandler "/" saveBlob app 
                        |> withName "saveBlob"
                        //|> accepts<Blob.BlobMeta> MediaTypeNames.Application.Json
                        |> produces<Blob.BlobMeta> StatusCodes.Status200OK

                DeleteBlob = 
                    fun app -> 
                        delete |> urlHandler "/" deleteBlob app 
                        |> withName "deleteBlob" 
            }
        
        endPoints
