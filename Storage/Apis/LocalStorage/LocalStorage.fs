namespace Storage.Apis.LocalStorage

open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.Route
open HQLHttpLibrary.Route.RoutePath
open Storage.IStorage
open Storage.LocalStorage
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Routing
open DataModel

module LocalStorage =
    let registerLocalStorageEndpoints<'a when 'a :> IEndpointRouteBuilder> (app: 'a) =
        let blobEnds = Blob.registerBlobEndpoints
        //let imgEnds : RouteLeaf list list = []

        let api =
             "local-storage" >=> [
                "blob" >=> [
                    guid "id" >=> [
                        route blobEnds.SaveBlob
                        route blobEnds.DeleteBlob
                        "data" >=> [ route blobEnds.GetBlobData ]
                        "meta" >=> [ route blobEnds.GetBlobMeta ]
                    ]
                ]
                "image" >=> []
             ]
             
        do app |> applyRoutes api 


(*        let localStorageApi = 
            app
            |> group "/local-storage" 
            |> tag "Local Storage"

        let blobApiGroup = 
            localStorageApi
            |> group "/blob"
           
        let blobIdApiGroup = 
            blobApiGroup
            |> group "/{id}"


        blobIdApiGroup |> group "/data" |> blobEnds.GetBlobData |> ignore
        blobIdApiGroup |> group "/meta" |> blobEnds.GetBlobMeta |> ignore
        blobIdApiGroup |> blobEnds.SaveBlob |> ignore
        blobIdApiGroup |> blobEnds.DeleteBlob |> ignore
*)


