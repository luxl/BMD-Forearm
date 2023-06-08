namespace Storage.Apis.LocalStorage

open Microsoft.Extensions.Configuration
open HQLHttpLibrary.HttpHandler
open HQLHttpLibrary.DB
open Storage
open Storage.IStorage
open Storage.LocalStorage
open System.IO
open HQLHttpLibrary.Parser
open Microsoft.AspNetCore.Http
open System
open Blob
open Microsoft.AspNetCore.Builder

module Common =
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
