
namespace Storage

open System
open System.IO
open System.Threading
open DataModel
open Microsoft.Extensions.DependencyInjection
open VFCore.Restful.Utils
open System.Security.Cryptography
open System.Threading.Tasks

module LocalStorage =
    open IStorage

    let aesKey = Convert.FromBase64String("wTPtqEEKy/BpYi0dPBJeUKj82j8JsCMYI9lYjsIoTlY=")

    let getAes (id : Guid) = 
        let aes = Aes.Create()
        do aes.Key <- aesKey
        do aes.IV <- id.ToByteArray()
        aes

    let getEncryptor (aes : Aes) cryptoStreamMode = 
        match cryptoStreamMode with
        | CryptoStreamMode.Write -> aes.CreateEncryptor(aes.Key, aes.IV)
        | CryptoStreamMode.Read -> aes.CreateDecryptor(aes.Key,aes.IV)
        | o -> failwith $"unknown CryptoStreamMode {o}"

    type LocalStorageEncryptStreamWrapper(aes, fileStream, cryptoStreamMode) =
        inherit CryptoStream(fileStream,getEncryptor aes cryptoStreamMode,cryptoStreamMode) with
            override _.Dispose(disposing) =
                base.Dispose(disposing)
                fileStream.Dispose(disposing)
                aes.Dispose()

            override this.DisposeAsync() = 
                let selfDispose = base.DisposeAsync()
                let res = 
                    task {
                        do! selfDispose
                        do! fileStream.DisposeAsync()
                        do aes.Dispose()
                    } 
                    |> ValueTask
                res

    module Blob = 
        open Blob
        open DataModel.Types
        let private saver : Saver ManagerReader = fun readerEnv -> 
            let initBlobToDbAsync = fun (p : BlobParam) (targetPath : string) (cancel : CancellationToken Nullable) -> 
                task {
                    let blob = p 
                    let fileToWriteTo = targetPath;
                    let blobMeta = new BlobMeta(
                        Id = blob.Id,
                        BlobType = blob.BlobType.ToString(),
                        Description = blob.Description,
                        StorageLocation = fileToWriteTo,
                        CreatedAt = DateTimeOffset.UtcNow
                    )
                    
                    use scope = readerEnv.DB.CreateScope();
                    let db = scope.ServiceProvider.GetRequiredService<BmdDb>();

                    let! insertBlobToDB = blobMeta.InsertToDbAsync(db,cancel.GetValueOrDefault())

                    printfn "save blob meta done"
                    return blobMeta
                }
            { 
                new Saver with
                member _.SaverStream (param, cancel) =
                    task {
                        let blob = param 
                        let id = blob.Id
                        let fileToWriteTo = Path.Combine(readerEnv.StorageDirectory.FullName, string id);
                        if File.Exists fileToWriteTo then
                            failwith $"File with name {fileToWriteTo} already exist!"  
                        
                        let aes = getAes id
                        let streamToWriteTo = fun () -> 
                            new LocalStorageEncryptStreamWrapper(aes, File.Open(fileToWriteTo, FileMode.Create), CryptoStreamMode.Write)
                            :> Stream
                        let! meta = initBlobToDbAsync blob fileToWriteTo cancel
                        return {
                            Stream = streamToWriteTo 
                            BlobMeta = meta
                        }
                    }

                member _.SaveAsync (param,cancel) =
                    task {
                        let blob = param.Blob 
                        let id = blob.Id
                        let fileToWriteTo = Path.Combine(readerEnv.StorageDirectory.FullName, string id);
                        if File.Exists fileToWriteTo then
                            failwith $"File with name {fileToWriteTo} already exist!"
                        
                        try
                            let aes = getAes id
                            use streamToWriteTo = 
                                new LocalStorageEncryptStreamWrapper(aes, File.Open(fileToWriteTo, FileMode.Create), CryptoStreamMode.Write)

                            do! param.DataStream.CopyToAsync(streamToWriteTo, cancel.GetValueOrDefault())
                            return! initBlobToDbAsync blob fileToWriteTo cancel
                        with
                        | e -> 
                            do File.Delete fileToWriteTo
                            return throwExp e
                    }
            }

        let private deleter : Deleter ManagerReader = fun readerEnv ->
            {
                new Deleter with
                member _.DeleteByBlobIdAsync (bid,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let storageContext = new StorageSchema.DataContext(db)
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = bid), cancel.GetValueOrDefault())
                        
                        do File.Delete(blob.StorageLocation)
            
                        let! deleteBlobDb = blob.DeleteDbAsync(db,cancel.GetValueOrDefault())
                        return ()
                    }
            }

        let private finder : Finder ManagerReader = fun readerEnv ->
            {
                new Finder with

                member _.FindBlobMetaOnlyAsync (blobId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let storageContext = new StorageSchema.DataContext(db)
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        return blob
                    }

                member _.FindBinaryDataOnlyAsync (blobId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let storageContext = new StorageSchema.DataContext(db)
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        let aes = getAes blob.Id
                        return 
                            new LocalStorageEncryptStreamWrapper(aes, File.OpenRead(blob.StorageLocation), CryptoStreamMode.Read)
                            :> Stream
                    }

                member _.FindBinaryByBlobIdAsync (blobId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let storageContext = new StorageSchema.DataContext(db)
                        let! blob = storageContext.Blobs.FindSingleAsync((fun b -> b.Id = blobId), cancel.GetValueOrDefault())
                        let aes = getAes blob.Id
                        let fileStream = 
                            new LocalStorageEncryptStreamWrapper(aes, File.OpenRead(blob.StorageLocation), CryptoStreamMode.Read)
                        return {
                            Meta = blob
                            Stream = fileStream :> Stream
                        }
                    }
            }

        let storageManager : StorageManager ManagerReader = fun readerEnv -> {
            new StorageManager with
            member _.Save = saver readerEnv
            member _.Delete = deleter readerEnv
            member _.Find = finder readerEnv
        }
        
    module Image = 
        open Image
        open DataModel.Types

        let private saver : Saver ManagerReader = fun readerEnv -> 
            let blobStorage = Blob.storageManager readerEnv
            let saveImgMetaAsync = fun (meta : ImageMeta) (cancel : CancellationToken Nullable) -> task {
                let img = meta.Image
                let affine = meta.Affine
                let shape = meta.Shape
                let scale = meta.Scale
                
                use scope = readerEnv.DB.CreateScope();
                let db = scope.ServiceProvider.GetRequiredService<BmdDb>();

                do! img.InsertImageToDbAsync(affine,shape, scale, db,cancel.GetValueOrDefault())
                printfn "save image meta done"
            }
            {
                new Saver with
                member _.ImageSaverStreamWithMeta (param,cancel) = 
                    task {
                        let meta = param.ImageMeta
                        do! saveImgMetaAsync meta cancel
                        
                        let! blobSaverStream = blobStorage.Save.SaverStream(param.ImageBlobParameters,cancel)
                        
                        return {
                            Image = meta.Image
                            BlobMeta = blobSaverStream.BlobMeta
                            Stream = blobSaverStream.Stream
                        }
                    }
                member _.ImageSaverStreamOnly (p,cancel) = blobStorage.Save.SaverStream(p,cancel)

                member _.SaveImageAsync (param,cancel) =
                    task {
                        let! saveBlob = blobStorage.Save.SaveAsync (param.ImageBlobParameters,cancel)
                        let meta = param.ImageMeta
                        do! saveImgMetaAsync meta cancel

                        return {
                            Image = meta.Image
                            Blob = saveBlob
                        }
                    }

                member _.SaveImageMetaAsync (param,cancel) =
                    task {
                        do! saveImgMetaAsync param cancel
                        return param
                    }

                member _.SaveImageDataAsync (param,cancel) = blobStorage.Save.SaveAsync (param,cancel)

                member _.SaveImageRoiAsync (param,cancel) =
                    task {

                        let imgRoi = new ImageSchema.ImageRoi (
                            Id = param.ImageId,
                            RoiType = param.RoiType.GetEnumDisplayName(),
                            Roi = param.JsonData
                        )

                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let! _ = imgRoi.InsertToDbAsync(db,cancel.GetValueOrDefault())

                        return imgRoi
                    }
            }

        let private deleter : Deleter ManagerReader = fun readerEnv -> 
            let blobStorage = Blob.storageManager readerEnv
            {
                new Deleter with
                member _.DeleteByIdAsync (imgId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let imageContext = new ImageSchema.DataContext(db)
                        do! imageContext.Images.FullDeleteDbAsync(imgId, cancel.GetValueOrDefault())
                        do! blobStorage.Delete.DeleteByBlobIdAsync(imgId,cancel)
                        return ()
                    }
            }

        let private finder : Finder ManagerReader = fun readerEnv -> 
            let blobStorage = Blob.storageManager readerEnv
            {
                new Finder with
                member _.FindImageByIdAsync (imgId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let imageContext = new ImageSchema.DataContext(db)
                        
                        let! blob = blobStorage.Find.FindBinaryByBlobIdAsync(imgId,cancel)
                        let! img = imageContext.Images.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! affine = imageContext.ImageAffines.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! shape = imageContext.ImageShapes.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! scale = imageContext.ImageScales.FindAsync(imgId, cancel.GetValueOrDefault())

                        let meta = 
                            {
                                Image = img
                                Affine = affine
                                Shape = shape
                                Scale = scale
                            }

                        let wrap : Wrapper = {
                            Image = meta
                            Blob = blob
                        }

                        return wrap
                    }

                member _.FindImageDataByIdAsync (imgId,cancel) = blobStorage.Find.FindBinaryDataOnlyAsync(imgId,cancel)

                member _.FindImageMetaAndBlobMetaByIdAsync (imgId,cancel) =
                    task {
                        let! blob = blobStorage.Find.FindBlobMetaOnlyAsync(imgId,cancel)
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let imageContext = new ImageSchema.DataContext(db)
                        
                        let! img = imageContext.Images.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! affine = imageContext.ImageAffines.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! shape = imageContext.ImageShapes.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        let! scale = imageContext.ImageScales.FindAsync(imgId, cancel.GetValueOrDefault())

                        let meta = 
                            {
                                Image = img
                                Affine = affine
                                Shape = shape
                                Scale = scale
                            }

                        let imgBlobMeta : ImageBlobMeta = {
                            Image = meta
                            Blob = blob
                        }

                        return imgBlobMeta
                    }

                member _.FindImageRoiByIdAsync (imgId,cancel) =
                    task {
                        use scope = readerEnv.DB.CreateScope();
                        let db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        let imageContext = new ImageSchema.DataContext(db)
            
                        let! roi = imageContext.ImageRois.FindSingleAsync((fun img -> img.Id = imgId), cancel.GetValueOrDefault())
                        return roi
                    }
            }

        let storageManager : StorageManager ManagerReader = fun readerEnv -> {
            new StorageManager with
            member _.Save = saver readerEnv
            member _.Delete = deleter readerEnv
            member _.Find = finder readerEnv
        }

    module Disk =
        open Disk
        let private diskManager : StorageManager ManagerReader = fun readerEnv ->
            {
                new StorageManager with
                member _.Info () =  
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

        member this.Storage = {
            new IStorage with
            member _.Disk = Disk.storageManager env
            member _.Blob = Blob.storageManager env
            member _.Image = Image.storageManager env
        }
    