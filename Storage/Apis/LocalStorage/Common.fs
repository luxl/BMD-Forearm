namespace Storage.Apis.LocalStorage

open Microsoft.Extensions.Configuration
open VFCore.Restful.DbHelpers
open VFCore.Restful.RestfulOperators
open Storage.IStorage
open Storage.LocalStorage
open System.IO
open DataModel

module Common =
    let storageDb = dbConnection<BmdDb>

    let imageContext =        
        RestfulHandlerCE() {
            let! db = storageDb
            return db.Image
        }
        
    let storageContext =        
        RestfulHandlerCE() {
            let! db = storageDb
            return db.Storage
        }

    let localStorage =
        RestfulHandlerCE() {
            let! db = serviceProvider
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
