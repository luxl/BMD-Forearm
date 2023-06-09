namespace Storage.Apis.LocalStorage

open Microsoft.Extensions.Configuration
open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.DB
open Storage
open Storage.IStorage
open Storage.LocalStorage
open System.IO
open DataModel

module Common =
    let imageContext =        
        handler {
            let! db = databaseConnection
            return new ImageSchema.DataContext(db)
        }
        
    let storageContext =        
        handler {
            let! db = databaseConnection
            return new StorageSchema.DataContext(db)
        }

    let localStorage =
        handler {
            let! db = databaseConnection
            let! config = configuration
            let storageDefPath = 
                config
                    .GetSection("Storage")
                    .GetValue<string>("LocalStoragePath")

            return 
                new LocalStorage({
                    DB = db
                    StorageDirectory = new DirectoryInfo(storageDefPath)
                });
        }

