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
    let storageDb = databaseConnection<BmdDb>

    let imageContext =        
        handler {
            let! db = storageDb
            return db.Image
        }
        
    let storageContext =        
        handler {
            let! db = storageDb
            return db.Storage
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
