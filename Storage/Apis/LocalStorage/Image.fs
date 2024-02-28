namespace Storage.Apis.LocalStorage


open System
open System.Net.Mime
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Builder
open Microsoft.AspNetCore.Routing
open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.Parser
open HQLHttpLibrary.DB
open HQLHttpLibrary.Route
open HQLHttpLibrary.UploadedFile
open DataModel
open DataModel.Types
open Common
open Storage.IStorage

module Image =
    let getImageMeta =
        handler {
            let! localStorage = localStorage

            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! meta = 
                fromAsync(fun c -> 
                    localStorage.Storage.Image.Find.FindImageMetaAndBlobMetaByIdAsync(imgId,Nullable c)
                )
                |> catch (fun () -> Results.NotFound())

            return Results.Json(meta)
        }

    let getImageData =
        handler {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))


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
                |> catch (fun () -> Results.NotFound())

            return Results.Stream(stream)
        }

    let getImageRoi =
        handler {
            let! localStorage = localStorage

            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! roi = 
                fromAsync(fun c -> 
                    localStorage.Storage.Image.Find.FindImageRoiByIdAsync(imgId,Nullable c)
                )
                |> catch (fun () -> Results.NotFound())

            return Results.Json(roi)
        }

    let saveImageMeta =
        handler {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! body = requestBody
            let! bodyContent = readSingleFileFromStream body

            let! imageMeta =
                bodyContent
                |> jsonStrToObj<Image.ImageMeta>
                |> result
                |> required (fun () -> Results.BadRequest("Cannot parse body content to ImageMeta!"))


            let! db = databaseConnection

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
                |> catch (fun () -> Results.Problem("cannot save image meta"))


            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveImageMeta)
        }

    let saveImageData =
        handler {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))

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
                |> catch (fun () -> Results.Problem("cannot save image data"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveBlobResult)
        }

    let saveImageRoi =
        handler {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse image id into guid"))

            let! roiType =
                fromRoute "roiType" enum<Image.RoiType>
                |> required (fun () -> Results.BadRequest("Failed to parse roiType into ImageRoiType"))

            let! body = requestBody
            let! roiContent = readSingleFileFromStream body

            let! roiJson =
                roiContent
                |> json
                |> result
                |> required (fun () -> Results.BadRequest("Cannot parse body content to json!"))

            let! db = databaseConnection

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
                |> catch (fun () -> Results.Problem("cannot save image roi"))

            let! commit = fromAsync(fun c -> task { return! transaction.CommitAsync(c) })
            return Results.Json(saveImageRoi)
        }

    let deleteImage =
        handler {
            let! localStorage = localStorage
            
            let! imgId =
                fromRoute "id" guid
                |> required (fun () -> Results.BadRequest("Failed to parse blob id into guid"))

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
                |> catch (fun () -> Results.Problem("cannot delete image blob"))

            return Results.Ok()
        }

    type ImageApi<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> = {
        GetImageMeta : RouteReader<'a>
        GetImageData : RouteReader<'a>
        GetImageRoi : RouteReader<'a>
        SaveImageMeta: RouteReader<'a>
        SaveImageData: RouteReader<'a>
        SaveImageRoi : RouteReader<'a>
        DeleteImage : RouteReader<'a>
    }

    let registerImageEndpoints<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> : ImageApi<'a> =            
        let endPoints =
            { 
                GetImageData = 
                    fun app -> 
                        get |> routeHandler "/" getImageData app 
                        |> name "getImageData" 
                        |> produces<byte[]> StatusCodes.Status206PartialContent
                
                GetImageMeta =
                    fun app -> 
                        get |> routeHandler "/" getImageMeta app 
                        |> name "getImageMeta" 
                        |> produces<Image.ImageMeta> StatusCodes.Status200OK

                GetImageRoi =
                    fun app -> 
                        get |> routeHandler "/" getImageRoi app 
                        |> name "getImageRoi" 
                        |> produces<ImageSchema.ImageRoi> StatusCodes.Status200OK

                SaveImageMeta =
                    fun app -> 
                        post |> routeHandler "/" saveImageMeta app 
                        |> name "saveImageMeta" 
                        |> accepts<Image.ImageMeta> MediaTypeNames.Application.Json
                        |> produces<Image.ImageMeta> StatusCodes.Status200OK

                SaveImageData =
                    fun app -> 
                        post |> routeHandler "/" saveImageData app 
                        |> name "saveImageData"
                        |> produces<StorageSchema.Blob> StatusCodes.Status200OK

                SaveImageRoi =
                    fun app -> 
                        post |> routeHandler "/" saveImageRoi app 
                        |> name "saveImageRoi" 
                        |> accepts<string> MediaTypeNames.Application.Json
                        |> produces<ImageSchema.ImageRoi> StatusCodes.Status200OK

                DeleteImage = 
                    fun app -> 
                        delete |> routeHandler "/" deleteImage app 
                        |> name "deleteImage" 
            }
        
        endPoints
