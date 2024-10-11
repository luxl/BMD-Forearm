namespace Storage.Apis.LocalStorage

open VFCore.Restful.Utils
open VFCore.Restful.RestfulOperators
open Storage.IStorage
open Storage.LocalStorage
open Microsoft.AspNetCore.Routing
open Microsoft.AspNetCore.Builder

module LocalStorage =
    let registerLocalStorageEndpoints<'a when 'a :> IEndpointRouteBuilder and 'a :> IEndpointConventionBuilder> (app: 'a) =
        let diskEnds = Disk.registerDiskEndpoints
        let blobEnds = Blob.registerBlobEndpoints
        let imgEnds = Image.registerImageEndpoints

        let api =
             "local-storage" >-> [
                "disk" >-> [ 
                    "info" >-> [ withUrl diskEnds.GetDiskInfo ]
                ]
                "blob" >-> [
                    guidParam "id" >-> [
                        withUrl blobEnds.SaveBlob
                        withUrl blobEnds.DeleteBlob
                        "data" >-> [ withUrl blobEnds.GetBlobData ]
                        "meta" >-> [ withUrl blobEnds.GetBlobMeta ]
                    ]
                ]
                "image" >-> [
                    guidParam "id" >-> [
                        withUrl imgEnds.DeleteImage
                        "data" >-> [
                            withUrl imgEnds.GetImageData
                            withUrl imgEnds.SaveImageData
                        ]
                        "meta" >-> [
                            withUrl imgEnds.GetImageMeta
                            withUrl imgEnds.SaveImageMeta
                        ]
                        "roi" >-> [
                            withUrl imgEnds.GetImageRoi
                            string "roiType" >-> [ withUrl imgEnds.SaveImageRoi ]
                        ]
                    ]
                ]
             ] <-- withTag "Local Storage"
             
        do app |> useRoutes api 
