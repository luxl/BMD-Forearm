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

        let registerBlobEndpoints =            
            let getBlobData = 
                "/data" 
                |> getRouteLeaf {
                        Handler = getBlobData
                        Name = "getBlobData"
                    }

            let getBlobMeta = 
                "/meta"
                |> getRouteLeaf {
                        Handler = getBlobMeta
                        Name = "getBlobMeta"
                    }

            let blob = { 
                defRouteLeaf "" with
                    Post = Some {
                        Handler = saveBlob
                        Name = "saveBlob"
                    }
                    Delete = Some {
                        Handler = deleteBlob
                        Name = "deleteBlob"
                    }
            }

            let endPoints =
                [ 
                    getBlobData
                    getBlobMeta
                    blob
                ]
                |> choose "/{id}" 
                |> choose "blob"
            
            endPoints
