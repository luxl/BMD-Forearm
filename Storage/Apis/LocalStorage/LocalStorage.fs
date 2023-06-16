namespace Storage.Apis.LocalStorage

open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.Route
open HQLHttpLibrary.Route.RoutePath
open Storage.IStorage
open Storage.LocalStorage
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open DataModel
open Microsoft.AspNetCore.Builder

module LocalStorage =
    let registerLocalStorageEndpoints<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> (app: 'a) =
        let diskEnds = Disk.registerDiskEndpoints
        let blobEnds = Blob.registerBlobEndpoints
        let imgEnds = Image.registerImageEndpoints

        let api =
             "local-storage" >=> [
                "disk" >=> [ 
                    "info" >=> [ route diskEnds.GetDiskInfo ]
                ]
                "blob" >=> [
                    guid "id" >=> [
                        route blobEnds.SaveBlob
                        route blobEnds.DeleteBlob
                        "data" >=> [ route blobEnds.GetBlobData ]
                        "meta" >=> [ route blobEnds.GetBlobMeta ]
                    ]
                ]
                "image" >=> [
                    guid "id" >=> [
                        route imgEnds.DeleteImage
                        "data" >=> [
                            route imgEnds.GetImageData
                            route imgEnds.SaveImageData
                        ]
                        "meta" >=> [
                            route imgEnds.GetImageMeta
                            route imgEnds.SaveImageMeta
                        ]
                        "roi" >=> [
                            route imgEnds.GetImageRoi
                            string "roiType" >=> [ route imgEnds.SaveImageRoi ]
                        ]
                    ]
                ]
             ] <~ tag "Local Storage"
             
        do app |> applyRoutes api 
