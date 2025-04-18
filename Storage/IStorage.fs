namespace Storage

open System
open System.IO
open LinqToDB
open System.Threading.Tasks
open System.Threading
open DataModel
open DataModel.Types

module IStorage =
    type StorageManagerEnvironment = {
        DB : IServiceProvider
        StorageDirectory : DirectoryInfo
    }

    type ManagerReader<'a> = StorageManagerEnvironment -> 'a

    module Blob = 
        type BlobMeta = StorageSchema.Blob

        type BlobParam = {
            Id : Guid
            BlobType : DataModel.Types.Blob.BlobType
            Description : string
        }

        type SaverParameters = {
            DataStream : Stream
            Blob : BlobParam
        }

        type SaverStreamReturn = {
            Stream : Func<Stream>
            BlobMeta : BlobMeta
        }

        type Saver = 
            abstract member SaveAsync : SaverParameters * CancellationToken Nullable -> StorageSchema.Blob Task
            abstract member SaverStream : BlobParam * CancellationToken Nullable -> SaverStreamReturn Task

        type Deleter = 
            abstract member DeleteByBlobIdAsync : Guid * CancellationToken Nullable -> Task

        type BlobFinderReturn = {
            Meta : BlobMeta 
            Stream : Stream
        }

        type Finder = 
            abstract member FindBlobMetaOnlyAsync : Guid * CancellationToken Nullable -> BlobMeta Task
            abstract member FindBinaryDataOnlyAsync : Guid * CancellationToken Nullable -> Stream Task
            abstract member FindBinaryByBlobIdAsync : Guid * CancellationToken Nullable -> BlobFinderReturn Task
        
        type StorageManager =
            abstract member Save : Saver
            abstract member Delete : Deleter
            abstract member Find : Finder

    module Image = 
        type ImageMeta = {
            Image : ImageSchema.Image
            Affine : ImageSchema.ImageAffine
            Shape : ImageSchema.ImageShape
            Scale : ImageSchema.ImageScale
        }

        type ImageBlobMeta = {
            Image : ImageMeta
            Blob : Blob.BlobMeta
        }

        type Wrapper = {
            Image : ImageMeta
            Blob : Blob.BlobFinderReturn
        }

        type ImageSaverParameters = {
            ImageMeta : ImageMeta
            ImageBlobParameters : Blob.SaverParameters
        }
        
        type ImageSaverStreamWithMetaParameter = {
            ImageMeta : ImageMeta
            ImageBlobParameters : Blob.BlobParam
        }

        type ImageSaverStreamWithMetaReturn = {
            Image : ImageSchema.Image
            BlobMeta : Blob.BlobMeta
            Stream : Stream Func
        }

        type ImageRoiSaverParameters = {
            ImageId : Guid
            JsonData : string
            RoiType : Image.RoiType
        }

        type ImageSaverReturn = {
            Image : ImageSchema.Image
            Blob : Blob.BlobMeta
        }

        type Saver = 
            abstract member SaveImageAsync : ImageSaverParameters * CancellationToken Nullable -> ImageSaverReturn Task
            abstract member ImageSaverStreamWithMeta : ImageSaverStreamWithMetaParameter * CancellationToken Nullable -> ImageSaverStreamWithMetaReturn Task
            abstract member SaveImageMetaAsync : ImageMeta * CancellationToken Nullable -> ImageMeta Task
            abstract member SaveImageDataAsync : Blob.SaverParameters * CancellationToken Nullable ->  StorageSchema.Blob Task

            abstract member ImageSaverStreamOnly : Blob.BlobParam * CancellationToken Nullable ->  Blob.SaverStreamReturn Task
            abstract member SaveImageRoiAsync : ImageRoiSaverParameters * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        

        type Deleter = 
            abstract member DeleteByIdAsync : Guid * CancellationToken Nullable -> Task
        

        type Finder = 
            abstract member FindImageByIdAsync : Guid * CancellationToken Nullable -> Wrapper Task
            abstract member FindImageDataByIdAsync : Guid * CancellationToken Nullable -> Stream Task
            abstract member FindImageMetaAndBlobMetaByIdAsync : Guid * CancellationToken Nullable -> ImageBlobMeta Task
            abstract member FindImageRoiByIdAsync : Guid * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        

        type StorageManager = 
            abstract member Save : Saver
            abstract member Delete : Deleter
            abstract member Find : Finder
        

    module Disk =
        type Info = {
            AvailableFreeSpace : int64
            DriveFormat : string
            DriveType : string
            IsReady : bool
            Name : string
            RootDirectory : string
            TotalFreeSpace : int64
            TotalSize : int64
            VolumeLabel : string
        }
        type StorageManager = 
            abstract member Info : unit -> Info
        

    type IStorage = 
        abstract member Disk : Disk.StorageManager
        abstract member Blob : Blob.StorageManager
        abstract member Image : Image.StorageManager
    