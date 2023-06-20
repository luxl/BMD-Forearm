namespace Storage

open System
open System.IO
open DataModel
open HQLHttpLibrary.Raise

module LocalStorage =
    open IStorage

    module Blob = 
        open Blob
        open DataModel.Types
        let private saver : Saver ManagerReader = fun readerEnv -> 
            //let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            {
                SaveAsync = fun (param,cancel) -> 
                    task {
                        let blob = param.Blob 
                        let id = blob.Id
                        let fileToWriteTo = Path.Combine(readerEnv.StorageDirectory.FullName, string id);
                        if File.Exists fileToWriteTo then
                            failwith $"File with name {fileToWriteTo} already exist!"
                        
                        try
                            let blobMeta = new BlobMeta(
                                Id = blob.Id,
                                BlobType = blob.BlobType,
                                Description = blob.Description,
                                StorageLocation = fileToWriteTo,
                                CreatedAt = DateTimeOffset.UtcNow
                            )

                            use streamToWriteTo = File.Open(fileToWriteTo, FileMode.Create)
            
                            do! param.DataStream.CopyToAsync(streamToWriteTo, cancel.GetValueOrDefault())

                            let! insertBlobToDB = blobMeta.InsertToDbAsync(readerEnv.DB,cancel.GetValueOrDefault())

                            return blobMeta
                        with
                        | e -> 
                            do File.Delete fileToWriteTo
                            return raise' e
                    }
            }

        let private deleter : Deleter ManagerReader = fun readerEnv -> 
            let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            {
                DeleteByBlobIdAsync = fun (bid,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = bid), cancel.GetValueOrDefault())
                        
                        do File.Delete(blob.StorageLocation)
            
                        let! deleteBlobDb = blob.DeleteDbAsync(readerEnv.DB,cancel.GetValueOrDefault())
                        return ()
                    }
            }

        let private finder : Finder ManagerReader = fun readerEnv -> 
            let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            {
                FindBlobMetaOnlyAsync = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        return blob
                    }

                FindBinaryDataOnlyAsync = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        return File.OpenRead(blob.StorageLocation) :> Stream
                    }

                FindBinaryByBlobIdAsync = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        let fileStream = File.OpenRead(blob.StorageLocation)
                        return {
                            Meta = blob
                            Stream = fileStream :> Stream
                        }
                    }
            }


        let storageManager : StorageManager ManagerReader = fun readerEnv -> {
            Save = saver readerEnv
            Delete = deleter readerEnv
            Find = finder readerEnv
        }
        
    module Image = 
        open Image
        open DataModel.Types

        let private saver : Saver ManagerReader = fun readerEnv -> 
            //let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            let blobStorage = Blob.storageManager readerEnv
            {
                SaveImageAsync = fun (param,cancel) -> 
                    task {
                        let! saveBlob = blobStorage.Save.SaveAsync (param.ImageBlobParameters,cancel)
                        let imgId = saveBlob.Id

                        let meta = param.ImageMeta
                        let img = meta.Image
                        let affine = meta.Affine
                        let shape = meta.Shape

                        do! img.InsertImageToDbAsync(affine,shape,readerEnv.DB,cancel.GetValueOrDefault())

                        return {
                            Image = img
                            Blob = saveBlob
                        }
                    }
                SaveImageMetaAsync = fun (param,cancel) -> 
                    task {
                        let img = param.Image
                        let affine = param.Affine
                        let shape = param.Shape

                        do! img.InsertImageToDbAsync(affine,shape,readerEnv.DB,cancel.GetValueOrDefault())

                        return param
                    }

                SaveImageDataAsync = fun (param,cancel) -> 
                    task {
                        return! blobStorage.Save.SaveAsync (param,cancel)
                    }

                SaveImageRoiAsync = fun (param,cancel) -> 
                    task {

                        let imgRoi = new ImageSchema.ImageRoi (
                            Id = param.ImageId,
                            RoiType = param.RoiType.StringValue(),
                            Roi = param.JsonData
                        )

                        let! _ = imgRoi.InsertToDbAsync(readerEnv.DB,cancel.GetValueOrDefault())

                        return imgRoi
                    }
            }

        let private deleter : Deleter ManagerReader = fun readerEnv -> 
            let blobStorage = Blob.storageManager readerEnv
            let imageContext = new ImageSchema.DataContext(readerEnv.DB)
            {
                DeleteByIdAsync = fun (imgId,cancel) -> 
                    task {
                        do! imageContext.Images.FullDeleteDbAsync(imgId, cancel.GetValueOrDefault())
                        do! blobStorage.Delete.DeleteByBlobIdAsync(imgId,cancel)
                        return ()
                    }
            }

        let private finder : Finder ManagerReader = fun readerEnv -> 
            let blobStorage = Blob.storageManager readerEnv
            let imageContext = new ImageSchema.DataContext(readerEnv.DB)
            {
                FindImageByIdAsync = fun (imgId,cancel) -> 
                    task {
                        let! blob = blobStorage.Find.FindBinaryByBlobIdAsync(imgId,cancel)
                        let! img = imageContext.Images.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! affine = imageContext.ImageAffines.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! shape = imageContext.ImageShapes.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        
                        let meta = 
                            {
                                Image = img
                                Affine = affine
                                Shape = shape
                            }

                        let wrap : Wrapper = {
                            Image = meta
                            Blob = blob
                        }

                        return wrap
                    }

                FindImageDataByIdAsync = fun (imgId,cancel) -> blobStorage.Find.FindBinaryDataOnlyAsync(imgId,cancel)

                FindImageMetaAndBlobMetaByIdAsync = fun (imgId,cancel) -> 
                    task {
                        let! blob = blobStorage.Find.FindBlobMetaOnlyAsync(imgId,cancel)
                        let! img = imageContext.Images.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! affine = imageContext.ImageAffines.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! shape = imageContext.ImageShapes.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        
                        let meta = 
                            {
                                Image = img
                                Affine = affine
                                Shape = shape
                            }

                        let imgBlobMeta : ImageBlobMeta = {
                            Image = meta
                            Blob = blob
                        }

                        return imgBlobMeta
                    }

                FindImageRoiByIdAsync = fun (imgId,cancel) -> 
                    task {
                        let! roi = imageContext.ImageRois.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        return roi
                    }
            }

        let storageManager : StorageManager ManagerReader = fun readerEnv -> {
            Save = saver readerEnv
            Delete = deleter readerEnv
            Find = finder readerEnv
        }

    module Disk =
        open Disk
        let private diskManager : StorageManager ManagerReader = fun readerEnv ->
            {
                Info = fun () ->  
                    printfn $"{readerEnv.StorageDirectory.FullName}"
                    let rootDir = Directory.GetDirectoryRoot(readerEnv.StorageDirectory.FullName)
                    let drive = new DriveInfo(rootDir)
                    {
                        AvailableFreeSpace = drive.AvailableFreeSpace
                        DriveFormat = drive.DriveFormat
                        DriveType = drive.DriveType.ToString()
                        IsReady = drive.IsReady
                        Name = drive.Name
                        RootDirectory = drive.RootDirectory.FullName
                        TotalFreeSpace = drive.TotalFreeSpace
                        TotalSize = drive.TotalSize
                        VolumeLabel = drive.VolumeLabel
                    }
            }

        let storageManager : StorageManager ManagerReader = fun readerEnv -> diskManager readerEnv

    type LocalStorage(env : StorageManagerEnvironment) =
        member _.SubDirectory (dirName : string) =
            new LocalStorage({
                DB = env.DB
                StorageDirectory = env.StorageDirectory.CreateSubdirectory(dirName)
            })

        member _.ParentDirectory () =
            new LocalStorage({
                DB = env.DB
                StorageDirectory = env.StorageDirectory.Parent
            })

        member this.SubTodayDateDirectory () = 
            let today = DateTimeOffset.UtcNow
            let dateFormat = "yyyy-MM-dd"
            let dateString = today.ToString(dateFormat)
            this.SubDirectory(dateString)

        interface IStorage with
            member _.Disk = Disk.storageManager env
            member _.Blob = Blob.storageManager env
            member _.Image = Image.storageManager env
