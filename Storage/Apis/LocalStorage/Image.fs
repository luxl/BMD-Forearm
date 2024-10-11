namespace Storage.Apis.LocalStorage


open System
open System.Net.Mime
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Routing
open VFCore.Restful.Validation
open VFCore.Restful.DbHelpers
open VFCore.Restful.RestfulOperators
open VFCore.Restful.FileHelpers
open DataModel
open DataModel.Types
open Common
open Storage.IStorage

module Image =
    let getImageMeta =
        RestfulHandlerCE() {
            let! localStorage = localStorage

            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! meta = 
                fromAsync(fun c -> 
                    localStorage.Storage.Image.Find.FindImageMetaAndBlobMetaByIdAsync(imgId,Nullable c)
                )
                |> handleExp (fun () -> Results.NotFound())

            return Results.Json(meta)
        }

    let getImageData =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))


            let! stream = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage
                                .Storage
                                .Image
                                .Find
                                .FindImageDataByIdAsync(imgId,Nullable c)                        
                    }
                )
                |> handleExp (fun () -> Results.NotFound())

            return Results.Stream(stream)
        }

    let getImageRoi =
        RestfulHandlerCE() {
            let! localStorage = localStorage

            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! roi = 
                fromAsync(fun c -> 
                    localStorage.Storage.Image.Find.FindImageRoiByIdAsync(imgId,Nullable c)
                )
                |> handleExp (fun () -> Results.NotFound())

            return Results.Json(roi)
        }

    let saveImageMeta =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! body = reqBody
            let! bodyContent = readFile body

            let! imageMeta =
                bodyContent
                |> toObjFromJson<Image.ImageMeta>
                |> result
                |> mustHave (fun () -> Results.BadRequest("Cannot parse body content to ImageMeta!"))


            let! db = dbConnection

            use! transaction = fromAsync(fun c -> task {
                    let! trans = db.BeginTransactionAsync(c)
                    return fun () -> trans
                })

            let! saveImageMeta = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage.SubTodayDateDirectory()
                                .Storage
                                .Image
                                .Save
                                .SaveImageMetaAsync(imageMeta,Nullable c)
                    }
                )
                |> handleExp (fun () -> Results.Problem("cannot save image meta"))


            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveImageMeta)
        }

    let saveImageData =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))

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
                                .Image
                                .Save
                                .SaveImageDataAsync(
                                {
                                    DataStream = body
                                    Blob = {
                                        Id = imgId
                                        BlobType = Blob.BlobType.HQLImage
                                        Description = null
                                    }
                                }                                    
                                ,Nullable c)
                    }
                )
                |> handleExp (fun () -> Results.Problem("cannot save image data"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveBlobResult)
        }

    let saveImageRoi =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! roiType =
                fromRoute "roiType" toEnum<Image.RoiType>
                |> mustHave (fun () -> Results.BadRequest("Failed to parse roiType into ImageRoiType"))

            let! body = reqBody
            let! roiContent = readFile body

            let! roiJson =
                roiContent
                |> toJsonToken
                |> result
                |> mustHave (fun () -> Results.BadRequest("Cannot parse body content to json!"))

            let! db = dbConnection

            use! transaction = fromAsync(fun c -> task {
                    let! trans = db.BeginTransactionAsync(c)
                    return fun () -> trans
                })

            let! saveImageRoi = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage.SubTodayDateDirectory()
                                .Storage
                                .Image
                                .Save
                                .SaveImageRoiAsync({
                                    ImageId = imgId
                                    JsonData = roiContent
                                    RoiType = roiType
                                },Nullable c)
                    }
                )
                |> handleExp (fun () -> Results.Problem("cannot save image roi"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveImageRoi)
        }

    let deleteImage =
        RestfulHandlerCE() {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" toGuid
                |> mustHave (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

            let! imageContext = imageContext
            let! storageContext = storageContext

            let! deleteBlob = 
                fromAsync(fun c -> 
                    task {
                        return! 
                            localStorage
                                .Storage
                                .Image
                                .Delete
                                .DeleteByIdAsync(imgId ,Nullable c)                        
                    }
                )
                |> handleExp (fun () -> Results.Problem("cannot delete image blob"))

            return Results.Ok()
        }

    type ImageApi<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> = {
        GetImageMeta : UrlBuilder<'a>
        GetImageData : UrlBuilder<'a>
        GetImageRoi : UrlBuilder<'a>
        SaveImageMeta: UrlBuilder<'a>
        SaveImageData: UrlBuilder<'a>
        SaveImageRoi : UrlBuilder<'a>
        DeleteImage : UrlBuilder<'a>
    }

    let registerImageEndpoints<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> : ImageApi<'a> =            
        let endPoints =
            { 
                GetImageData = 
                    fun app -> 
                        get |> urlHandler "/" getImageData app 
                        |> withName "getImageData" 
                        |> produces<byte[]> StatusCodes.Status206PartialContent
                
                GetImageMeta =
                    fun app -> 
                        get |> urlHandler "/" getImageMeta app 
                        |> withName "getImageMeta" 
                        |> produces<Image.ImageMeta> StatusCodes.Status200OK

                GetImageRoi =
                    fun app -> 
                        get |> urlHandler"/" getImageRoi app 
                        |> withName "getImageRoi" 
                        |> produces<ImageSchema.ImageRoi> StatusCodes.Status200OK

                SaveImageMeta =
                    fun app -> 
                        post |> urlHandler "/" saveImageMeta app 
                        |> withName "saveImageMeta" 
                        |> accepts<Image.ImageMeta> MediaTypeNames.Application.Json
                        |> produces<Image.ImageMeta> StatusCodes.Status200OK

                SaveImageData =
                    fun app -> 
                        post |> urlHandler "/" saveImageData app 
                        |> withName "saveImageData"
                        |> produces<StorageSchema.Blob> StatusCodes.Status200OK

                SaveImageRoi =
                    fun app -> 
                        post |> urlHandler "/" saveImageRoi app 
                        |> withName "saveImageRoi" 
                        |> accepts<string> MediaTypeNames.Application.Json
                        |> produces<ImageSchema.ImageRoi> StatusCodes.Status200OK

                DeleteImage = 
                    fun app -> 
                        delete |> urlHandler "/" deleteImage app 
                        |> withName "deleteImage" 
            }
        
        endPoints
