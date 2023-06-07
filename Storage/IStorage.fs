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

        type SaverParameters = {
            DataStream : Stream
            Meta : BlobMeta
        }

        type Saver = {
            SaveAsync : SaverParameters * CancellationToken Nullable -> StorageSchema.Blob Task
        }

        type Deleter = {
            DeleteByBlobIdAsync : Guid * CancellationToken Nullable -> Task
        }

        type Finder = {
            FindBlobMetaOnlyAsync : Guid * CancellationToken Nullable -> BlobMeta Task
            FindBinaryDataOnlyAsync : Guid * (FileStream -> Task) * CancellationToken Nullable -> Task
            FindBinaryByBlobIdAsync : Guid * (FileStream -> Task) * CancellationToken Nullable -> BlobMeta Task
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

        type Wrapper = {
            Image : ImageMeta
            Blob : Blob.BlobMeta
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
            SaveImageRoiAsync : ImageRoiSaverParameters * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        }

        type Deleter = {
            DeleteByIdAsync : Guid * CancellationToken Nullable -> Task
        }

        type Finder = {
            FindImageByIdAsync : Guid * (FileStream -> Task) * CancellationToken Nullable -> Wrapper Task
            FindImageRoiByIdAsync : Guid * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        }

        type StorageManager = {
            Save : Saver
            Delete : Deleter
            Find : Finder
        }

    type IStorage = 
        abstract member Blob : Blob.StorageManager
        abstract member Image : Image.StorageManager
    
