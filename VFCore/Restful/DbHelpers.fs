module VFCore.Restful.DbHelpers

open LinqToDB.Data
open Microsoft.Extensions.DependencyInjection
open RestfulOperators

let dbConnection<'T when 'T :> DataConnection> : RestfulHandler<'T> =
    serviceProvider
    |> map (fun s -> s.GetRequiredService<'T>())