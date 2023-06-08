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
type DatabaseConnection(options: DataOptions) =
    inherit DataConnection(options)

let AddPostgresDatabaseConnectionWithExtraConf
    (connectionString: string)
    (optionConf: DataOptions -> DataOptions)
    (builder: WebApplicationBuilder) 
    =
    builder.Services.AddLinqToDBContext<DatabaseConnection>
        (fun provider options -> (optionConf options).UsePostgreSQL(connectionString))

let AddPostgresDatabaseConnection 
    (connectionString: string)
    (builder: WebApplicationBuilder) 
    =
    AddPostgresDatabaseConnectionWithExtraConf connectionString id builder

let fetchDBConnection<'Target>
    (serviceScopeFactory: IServiceScopeFactory)
    (f: DatabaseConnection -> CancellationToken -> Task<'Target>)
    =
    Rx.using
        (fun () -> serviceScopeFactory.CreateScope())
        (fun (scope: IServiceScope) ->
            Rx.fromAsync
                (fun (cancel: CancellationToken) ->
                    let dbConnection =
                        scope.ServiceProvider.GetRequiredService<DatabaseConnection>()

                    f dbConnection cancel))

let fetchTable<'Table, 'Target when 'Table: not struct>
    (serviceScopeFactory: IServiceScopeFactory)
    (f: ITable<'Table> -> CancellationToken -> Task<'Target>)
    =
    let doFetchTable (dbConnection: DatabaseConnection) (cancel: CancellationToken) =
        let t = dbConnection.GetTable<'Table>()
        f t cancel

    doFetchTable
    |> fetchDBConnection serviceScopeFactory

let fetchAppDBConnection<'Target>
    (app: WebApplication)
    (f: DatabaseConnection -> CancellationToken -> Task<'Target>)
    =
    Rx.using
        (fun () -> app.Services.CreateScope())
        (fun (scope: IServiceScope) ->
            Rx.fromAsync
                (fun (cancel: CancellationToken) ->
                    let dbConnection =
                        scope.ServiceProvider.GetRequiredService<DatabaseConnection>()

                    f dbConnection cancel))

let fetchAppTable<'Table, 'Target when 'Table: not struct>
    (app: WebApplication)
    (f: ITable<'Table> -> CancellationToken -> Task<'Target>)
    =
    let doFetchTable (dbConnection: DatabaseConnection) (cancel: CancellationToken) =
        let t = dbConnection.GetTable<'Table>()
        f t cancel

    doFetchTable
    |> fetchAppDBConnection app

let databaseConnection: HttpHandler<DatabaseConnection> =
    service
    |> map (fun s -> s.GetRequiredService<DatabaseConnection>())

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

