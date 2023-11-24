module EncryptBlobStream

open System.Security.Cryptography
type EncryptBlobStream(stream,transform,mode) =
    inherit CryptoStream(stream,transform,mode)
        override _.Dispose(bool) =
            
            base.Dispose(bool)