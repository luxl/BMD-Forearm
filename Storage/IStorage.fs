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
        DB : IDataContext
        StorageDirectory : DirectoryInfo
    }

    type ManagerReader<'a> = StorageManagerEnvironment -> 'a

    module Blob = 
        type BlobMeta = StorageSchema.Blob

        type BlobParam = {
            Id : Guid
            BlobType : string
            Description : string
        }

        type SaverParameters = {
            DataStream : Stream
            Blob : BlobParam
        }

        type Saver = {
            SaveAsync : SaverParameters * CancellationToken Nullable -> StorageSchema.Blob Task
        }

        type Deleter = {
            DeleteByBlobIdAsync : Guid * CancellationToken Nullable -> Task
        }

        type BlobFinderReturn = {
            Meta : BlobMeta 
            Stream : Stream
        }

        type Finder = {
            FindBlobMetaOnlyAsync : Guid * CancellationToken Nullable -> BlobMeta Task
            FindBinaryDataOnlyAsync : Guid * CancellationToken Nullable -> Stream Task
            FindBinaryByBlobIdAsync : Guid * CancellationToken Nullable -> BlobFinderReturn Task
        }

        type StorageManager = {
            Save : Saver
            Delete : Deleter
            Find : Finder
        }

    module Image = 
        type ImageMeta = {
            Image : ImageSchema.Image
            Affine : ImageSchema.ImageAffine
            Shape : ImageSchema.ImageShape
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
        
        type ImageRoiSaverParameters = {
            ImageId : Guid
            JsonData : string
            RoiType : ImageRoiType
        }

        type ImageSaverReturn = {
            Image : ImageSchema.Image
            Blob : Blob.BlobMeta
        }

        type Saver = {
            SaveImageAsync : ImageSaverParameters * CancellationToken Nullable -> ImageSaverReturn Task
            SaveImageMetaAsync : ImageMeta * CancellationToken Nullable -> ImageMeta Task
            SaveImageDataAsync : Blob.SaverParameters * CancellationToken Nullable ->  StorageSchema.Blob Task
            SaveImageRoiAsync : ImageRoiSaverParameters * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        }

        type Deleter = {
            DeleteByIdAsync : Guid * CancellationToken Nullable -> Task
        }

        type Finder = {
            FindImageByIdAsync : Guid * CancellationToken Nullable -> Wrapper Task
            FindImageDataByIdAsync : Guid * CancellationToken Nullable -> Stream Task
            FindImageMetaAndBlobMetaByIdAsync : Guid * CancellationToken Nullable -> ImageBlobMeta Task
            FindImageRoiByIdAsync : Guid * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        }

        type StorageManager = {
            Save : Saver
            Delete : Deleter
            Find : Finder
        }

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
        type StorageManager = {
            Info : unit -> Info
        }

    type IStorage = 
        abstract member Disk : Disk.StorageManager
        abstract member Blob : Blob.StorageManager
        abstract member Image : Image.StorageManager
    