module HQLHttpLibrary.DB

open System.Linq
open System.Reactive.Linq
open System.Threading
open System.Threading.Tasks 
open HQLHttpLibrary.Prelude
open HQLHttpLibrary.HttpHandler
open LinqToDB
open LinqToDB.Configuration
open LinqToDB.Data
open Microsoft.AspNetCore.Http
open Microsoft.AspNetCore.Builder
open LinqToDB.AspNet
open Microsoft.Extensions.DependencyInjection
open HQLRxLibrary

  /////////////////////////////////////////
 // DB and Table connection and fetches //
////////////////////////////////////////
(*type DatabaseConnection(options: DataOptions) =
    inherit DataConnection(options)*)

let AddPostgresDatabaseConnectionWithExtraConf<'DB when 'DB :> DataConnection>
    (connectionString: string)
    (optionConf: DataOptions -> DataOptions)
    (builder: WebApplicationBuilder) 
    =
    builder.Services.AddLinqToDBContext<'DB>
        (fun provider options -> (optionConf options).UsePostgreSQL(connectionString))

let AddPostgresDatabaseConnection<'DB when 'DB :> DataConnection>
    (connectionString: string)
    (builder: WebApplicationBuilder) 
    =
    AddPostgresDatabaseConnectionWithExtraConf<'DB> connectionString id builder


let fetchDBConnection<'DB,'Target when 'DB :> DataConnection>
    (serviceScopeFactory: IServiceScopeFactory)
    (f: 'DB -> CancellationToken -> Task<'Target>)
    =
    Rx.using
        (fun () -> serviceScopeFactory.CreateScope())
        (fun (scope: IServiceScope) ->
            Rx.fromAsync
                (fun (cancel: CancellationToken) ->
                    let dbConnection =
                        scope.ServiceProvider.GetRequiredService<'DB>()

                    f dbConnection cancel))

let fetchTable<'DB, 'Table, 'Target when 'Table: not struct and 'DB :> DataConnection>
    (serviceScopeFactory: IServiceScopeFactory)
    (f: ITable<'Table> -> CancellationToken -> Task<'Target>)
    =
    let doFetchTable (dbConnection: 'DB) (cancel: CancellationToken) =
        let t = dbConnection.GetTable<'Table>()
        f t cancel

    doFetchTable
    |> fetchDBConnection serviceScopeFactory

let fetchAppDBConnection<'DB, 'Target when 'DB :> DataConnection>
    (app: WebApplication)
    (f: 'DB -> CancellationToken -> Task<'Target>)
    =
    Rx.using
        (fun () -> app.Services.CreateScope())
        (fun (scope: IServiceScope) ->
            Rx.fromAsync
                (fun (cancel: CancellationToken) ->
                    let dbConnection =
                        scope.ServiceProvider.GetRequiredService<'DB>()

                    f dbConnection cancel))

let fetchAppTable<'DB, 'Table, 'Target when 'Table: not struct and 'DB :> DataConnection>
    (app: WebApplication)
    (f: ITable<'Table> -> CancellationToken -> Task<'Target>)
    =
    let doFetchTable (dbConnection: 'DB) (cancel: CancellationToken) =
        let t = dbConnection.GetTable<'Table>()
        f t cancel

    doFetchTable
    |> fetchAppDBConnection app

let databaseConnection<'DB when 'DB :> DataConnection> : HttpHandler<'DB> =
    service
    |> map (fun s -> s.GetRequiredService<'DB>())

(*let withDBTransaction<'a> (db : DatabaseConnection) (h: HttpHandler<'a>) : HttpHandler<'a> =
    handler {
        let! transaction = fromAsync db.BeginTransactionAsync
        let! res = h
        do! fromAsync (fun c -> task { return! transaction.CommitAsync(c) })
        return res
    }*)

  //////////////////////
 // query operations //
//////////////////////

let limit (n: option<int>) (query: IQueryable<_>) =
    match n with
    | None -> query
    | Some n' -> query.Take(n')

let offset (n: option<int>) (query: IQueryable<_>) =
    match n with
    | None -> query
    | Some n' -> query.Skip(n')


  ////////////////////
 // query checkers //
////////////////////

let singleRowCountCheck (count: int) =
    match count with
    | 1 -> true
    | _ -> false


let querySingle (en: string) (x: IQueryable<'a>) : HttpHandler<'a> =
    Observable
        .FromAsync(x.Take(2).ToArrayAsync)
        .Select(fun rs ->
            match rs with
            | [||] -> HandlerResult.finished <| Results.NotFound($"querySingle failed: NotFound : ${en}")
            | [| x |] -> HandlerResult.result x
            | _ ->
                HandlerResult.finished
                <| Results.BadRequest($"querySingle failed: Multiple results when single is expected : ${en}"))
    |> const'
    
  /////////////////////
 // query Executors //
/////////////////////

let insertAsync<'a> (c:CancellationToken) (q : Linq.IValueInsertable<'a>) =
    q.InsertAsync(c)

