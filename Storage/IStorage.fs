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

        type Wrapper<'a> = {
            Meta : BlobMeta
            Data : 'a
        }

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
            FindBlobMetaOnly : Guid * CancellationToken Nullable -> BlobMeta Task
            FindBinaryDataOnly : Guid * CancellationToken Nullable -> byte array Task
            FindTextDataOnly : Guid * CancellationToken Nullable -> string Task
            FindBinaryByBlobIdAsync : Guid * CancellationToken Nullable -> byte array Wrapper Task
            FindTextByBlobIdAsync : Guid * CancellationToken Nullable -> string Wrapper Task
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
            ImageMeta : ImageMeta
            Blob : byte[] Blob.Wrapper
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
            Blob : StorageSchema.Blob
        }

        type Saver = {
            SaveImageAsync : ImageSaverParameters * CancellationToken Nullable -> ImageSaverReturn Task
            SaveImageRoiAsync : ImageRoiSaverParameters * CancellationToken Nullable -> ImageSchema.ImageRoi Task
        }

        type Deleter = {
            DeleteByIdAsync : Guid * CancellationToken Nullable -> Task
        }

        type Finder = {
            FindImageByIdAsync : Guid * CancellationToken Nullable -> Wrapper Task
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
    
