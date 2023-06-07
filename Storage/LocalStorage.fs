namespace Storage

open System
open System.IO
open DataModel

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
                        let blob = param.Meta
                        let id = blob.Id
                        let fileToWriteTo = Path.Combine(readerEnv.StorageDirectory.FullName, string id);
            
                        use streamToWriteTo = File.Open(fileToWriteTo, FileMode.Create)
            
                        do! param.DataStream.CopyToAsync(streamToWriteTo, cancel.GetValueOrDefault())

                        let! insertBlobToDB = blob.InsertToDbAsync(readerEnv.DB,cancel.GetValueOrDefault())

                        return blob
                    }
            }

        let private deleter : Deleter ManagerReader = fun readerEnv -> 
            let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            {
                DeleteByBlobIdAsync = fun (bid,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(bid,cancel.GetValueOrDefault())
                        
                        do File.Delete(blob.StorageLocation)
            
                        let! deleteBlobDb = blob.DeleteDbAsync(readerEnv.DB,cancel.GetValueOrDefault())
                        return ()
                    }
            }

        let private finder : Finder ManagerReader = fun readerEnv -> 
            let storageContext = new StorageSchema.DataContext(readerEnv.DB)
            {
                FindBlobMetaOnly = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(blobId,cancel.GetValueOrDefault())
                        return blob
                    }

                FindBinaryDataOnly = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(blobId,cancel.GetValueOrDefault())
                        let! data = File.ReadAllBytesAsync(blob.StorageLocation,cancel.GetValueOrDefault())
                        return data
                    }

                FindTextDataOnly = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(blobId,cancel.GetValueOrDefault())
                        let! data = File.ReadAllTextAsync(blob.StorageLocation,cancel.GetValueOrDefault())
                        return data
                    }

                FindBinaryByBlobIdAsync = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(blobId,cancel.GetValueOrDefault())
                        let! data = File.ReadAllBytesAsync(blob.StorageLocation,cancel.GetValueOrDefault())
                        return {
                            Meta = blob
                            Data = data
                        }
                    }

                FindTextByBlobIdAsync = fun (blobId,cancel) -> 
                    task {
                        let! blob = storageContext.Blobs.FindAsync(blobId,cancel.GetValueOrDefault())
                        let! data = File.ReadAllTextAsync(blob.StorageLocation,cancel.GetValueOrDefault())
                        return {
                            Meta = blob
                            Data = data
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
                        do! imageContext.Images.FullDeleteDbAsync(imgId,readerEnv.DB,cancel.GetValueOrDefault())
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
                        let! img = imageContext.Images.FindAsync(imgId)
                        let! affine = imageContext.ImageAffines.FindAsync(imgId)
                        let! shape = imageContext.ImageShapes.FindAsync(imgId)
                        
                        let meta = 
                            {
                                Image = img
                                Affine = affine
                                Shape = shape
                            }

                        return {
                            ImageMeta = meta
                            Blob = blob
                        }
                    }

                FindImageRoiByIdAsync = fun (imgId,cancel) -> 
                    task {
                        let! roi = imageContext.ImageRois.FindAsync(imgId,cancel.GetValueOrDefault())
                        return roi
                    }
            }

        let storageManager : StorageManager ManagerReader = fun readerEnv -> {
            Save = saver readerEnv
            Delete = deleter readerEnv
            Find = finder readerEnv
        }

    type LocalStorage(env : StorageManagerEnvironment) =
        interface IStorage with
            member _.Blob = Blob.storageManager env
            member _.Image = Image.storageManager env
