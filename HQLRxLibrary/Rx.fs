namespace HQLRxLibrary

open System
open System.Reactive
open System.Reactive.Linq
open System.Reactive.Concurrency
open System.Threading.Tasks
open System.Reactive.Threading.Tasks
open HKT
open Microsoft.Extensions.Logging
open FSharpPlus
open FSharpPlus.Data
open FSharp.Control.Reactive

module Rx =
    // free monad
    let rec runFree (p: Free<IObservable<'a>, 'a>) : IObservable<'a> =
        match Free.run p with
        | Choice1Of2 x -> Observable.Return(x)
        | Choice2Of2 p' -> p'.SelectMany(runFree)

    let rec runSwitch (p: Free<IObservable<'a>, 'a>) : IObservable<'a> =
        match Free.run p with
        | Choice1Of2 x -> Observable.Return(x)
        | Choice2Of2 p' -> p'.Select(runSwitch).Switch()

    let rec runMerge (p: Free<IObservable<'a>, 'a>) : IObservable<'a> =
        match Free.run p with
        | Choice1Of2 x -> Observable.Return(x)
        | Choice2Of2 p' -> p'.Select(runMerge).Merge()

    let rec runConcat (p: Free<IObservable<'a>, 'a>) : IObservable<'a> =
        match Free.run p with
        | Choice1Of2 x -> Observable.Return(x)
        | Choice2Of2 p' -> p'.Select(runConcat).Concat()

    let liftF (x: IObservable<'a>) : Free<IObservable<'a>, 'a> = Free.liftF x

    // Construct

    let pure' v = Observable.Return(v)
    let timer (scheduler: IScheduler) (time: TimeSpan) = Observable.Timer(time, scheduler)

    let fromAsync<'a> (f: (System.Threading.CancellationToken -> Task<'a>)) : IObservable<'a> = Observable.FromAsync(f)

    //|> runConcat

    let fromRequestReply
        (req: unit -> IObservable<unit>)
        (listen: IObservable<'a> -> IObservable<'b>)
        (signal: IObservable<'a>)
        : IObservable<'b> =
        let action = Observable.Defer(req)

        listen(signal)
            .Merge(action.SelectMany(fun () -> Observable.Empty()))

    let chain (xs: seq<IObservable<unit>>) : IObservable<unit> =
        xs
        |> Seq.fold ((fun x y -> x.SelectMany(fun () -> y))) (Observable.Return(()))

    let mapTo value = map (fun _ -> value)
    let mapi (f: 'a -> int -> 'b) (x: IObservable<'a>) = x.Select(f)

    let where (f: 'a -> bool) (x: IObservable<'a>) = x.Where(f)
    let wherei (f: 'a -> int -> bool) (x: IObservable<'a>) = x.Where(f)

    let window (opening: IObservable<'b>) (closing: 'b -> IObservable<'c>) (source: IObservable<'a>) =
        source.Window(opening, closing)

    let zip (a: IObservable<'a>) (b: IObservable<'b>) = a.Zip(b, (fun a_ b_ -> a_, b_))
    let zipWith f (a: IObservable<'a>) (b: IObservable<'b>) = a.Zip(b, f)

    let withLatestFrom (target: IObservable<'b>) (sampler: IObservable<'a>) =
        sampler.WithLatestFrom(target, (fun a b -> a, b))

    let shiftDelay (scheduler: IScheduler) (time: TimeSpan) (x: IObservable<'a>) = x.Delay(time, scheduler)
    let dueDelay (scheduler: IScheduler) (due: DateTimeOffset) (x: IObservable<'a>) = x.Delay(due, scheduler)


    let takeCount (n: int) (x: IObservable<'a>) = x.Take(n)

    let takeUntil (p: 'a -> bool) (x: IObservable<'a>) = x.TakeUntil(p)


    let skipCount (n: int) (x: IObservable<'a>) = x.Skip(n)

    let replay1 (x: IObservable<_>) = x.Replay(1) :> IObservable<_>

    let take1 (x: IObservable<'a>) = takeCount 1 x

    let any (x: IObservable<'a>) = x.Any()

    let indexed (x: IObservable<'a>) = mapi (fun a i -> a, i) x

    let merge (x: IObservable<'a>) (y: IObservable<'a>) = x.Merge(y)
    let (+) a b = merge a b
    let concat (a: IObservable<'a>) (b: IObservable<'a>) = a.Concat(b)

    let concatWith (a: IObservable<'a>) (b: IObservable<'a>) = b.Concat(a)

    let switch (a: IObservable<'a>) (b: IObservable<'a>) = merge (a.TakeUntil(b)) b

    let materialize (x: IObservable<'a>) = x.Materialize()

    let mergeAll (x: IObservable<IObservable<'a>>) = x.Merge()
    let switchAll (x: IObservable<IObservable<'a>>) = x.Switch()
    let concatAll (x: IObservable<IObservable<'a>>) = x.Concat()
    
    
(*
                                                      .-.
                                                     /   \
                                     _____.....-----|(o) |
                               _..--'          _..--|  .''
                             .'  o      _..--''     |  | |
                            /  _/_..--''            |  | |
                   ________/  / /                   |  | |
                  | _  ____\ / /                    |  | |
 _.-----._________|| ||lizi\\ /                     |  | |
|=================||=||_____\\                      |__|-'
|  P I -π- T E K  ||_||_____//                      (o\ |    //Working on progress...
|_________________|_________/                       |-\|
 `-------------._______.----'                      /  `.
    .,.,.,.,.,.,.,.,.,.,.,.,.,                    /     \
   ((O) o o o o ======= o o(O))               ._.'      / 
    `-.,.,.,.,.,.,.,.,.,.,.,-'                 `.......'
   *)

    let exhaustResultMap
        (f: 'a -> #IObservable<'c>)
        (source:IObservable<'a>)
        = Observable.Create (
            fun (o : IObserver<_>) -> 
                let mutable hasSubscription = false
                let mutable innerSub = None

                let onInnerCompleted () =
                    hasSubscription <- false
                    
                    innerSub
                    |> Option.iter dispose

                let onOuterNext x =
                    let afterMap = f x
                    if not hasSubscription then
                        hasSubscription <- true
                        
                        afterMap
                        |> Observable.subscribeSafeWithCallbacks 
                           (fun v -> o.OnNext(Result.Ok(v))) o.OnError onInnerCompleted
                        |> fun y -> innerSub <- Some y
                    else
                        o.OnNext(Result.Error(afterMap))
                source
                |> Observable.subscribeSafeWithCallbacks
                    onOuterNext o.OnError o.OnCompleted)

    let isOk
        (result : Result<'T,'TError>)
        = match result with
          | Ok _ -> true
          | Error _ -> false
    
    let isError
        (result : Result<'T,'TError>)
        = not (isOk result)
        
    let whereOK
        (source:IObservable<Result<'T,'TError>>)
        = source
          |> where isOk
            
    let whereError
        (source:IObservable<Result<'T,'TError>>)
        = source
          |> where isError
    
    let getOkObservable
        (source:IObservable<Result<'T,'TError>>)
        : IObservable<'T>
        = source.SelectMany(fun s ->
                                    match s with
                                    | Ok value -> Observable.Return(value)
                                    | _ -> Observable.Empty())
      
    let getErrorObservable
        (source:IObservable<Result<'T,'TError>>)
        : IObservable<'TError>
        = source.SelectMany(fun s ->
                                    match s with
                                    | Error value -> Observable.Return(value)
                                    | _ -> Observable.Empty())
    
    let mapResult
        (okSelector: 'T -> 'A)
        (errorSelector: 'TError -> 'B)
        (source: IObservable<Result<'T,'TError>>)
        = source
          |> map (fun result -> match result with
                                | Ok value -> Ok (okSelector value)
                                | Error e -> Error (errorSelector e))

    // 改为适配 FSharpPlus 的 scan operator
    let scan (f: 'b -> 'a -> 'b) (seed: 'b) (x: IObservable<'a>) = x.Scan(seed, (fun a c -> f a c))
    
    let using (source : unit -> 'Source) (f : 'Source -> IObservable<'Target>) = Observable.Using(source,f)

    let hotLazy (x: IObservable<'a>) = x.Publish().RefCount()
    
    let memorize (x: IObservable<'a>) = x.Replay(1).RefCount()

    let startWith (value: 'a) (x: IObservable<'a>) = x.StartWith(value)

    let ignore' (x: IObservable<'a>) = map ignore x

    let ignoreEmptyCast (x: IObservable<'a>) : IObservable<'b> =
        x.SelectMany(fun _ -> Observable.Empty())

    let delay (s: IScheduler) (t: TimeSpan) (x: IObservable<'a>) = x.Delay(t, s)

    let subscribeSafe (x: IObservable<'a>) (o: IObserver<'a>) = x.SubscribeSafe(o)

    let subscribeSafeWithCallbacks
        (x: IObservable<'a>)
        (onNext: 'a -> unit)
        (onError: exn -> unit)
        (onComplete: unit -> unit)
        =
        x.SubscribeSafe(Observer.Create((fun x' -> onNext (x')), (fun e -> onError (e)), (fun () -> onComplete ())))

    let recursive (init: IObservable<'TState>) (create: IObservable<'TState> -> IObservable<'TState>) =
        Observable.Create
            (fun (observer: IObserver<'TState>) ->
                let sub = new Subjects.Subject<'TState>()
                let dout = sub.SubscribeSafe(observer)
                let res = create (sub.AsObservable())
                let source = merge res init
                let drun = subscribeSafe source sub
                new Disposables.CompositeDisposable(sub, dout, drun) :> IDisposable)

    let mapComplete (xs: IObservable<'a>) (f: unit -> 'b) =
        xs.Aggregate((), (fun () _ -> ())) |> map f

    let split (p: 'a -> bool) (x: IObservable<'a>) =
        let left = where (p >> not) x
        let right = where p x
        left, right

    let fix (scheduler: IScheduler) (f: 'a -> IObservable<'a>) : IObservable<'a> =
        Observable
            .Empty()
            .Expand((fun v -> f v), scheduler)


    let whereSome (x: IObservable<option<'a>>) : IObservable<'a> =
        x
        |> map
            (fun x ->
                match x with
                | Some v -> pure' v
                | None -> Observable.Empty())
        |> mergeAll

    let logAndRetry (logger: ILogger<'a>) (xs: IObservable<'b>) =
        let ignoreNormalElements = Action<'b>(ignore)

        let logError =
            Action<exn>(fun e -> logger.LogError(e.ToString()))

        xs.Do(ignoreNormalElements, logError)

    let splitBy f (xs: IObservable<'a>) =
        let g = xs.GroupBy(f).Publish().RefCount()

        let t =
            g.SelectMany
                (fun x ->
                    if x.Key then
                        (x :> IObservable<'a>)
                    else
                        Observable.Empty())

        let f =
            g.SelectMany
                (fun x ->
                    if not x.Key then
                        (x :> IObservable<'a>)
                    else
                        Observable.Empty())

        (t, f)

    let bind (f: 'a -> IObservable<'b>) (xs: IObservable<'a>) = xs.SelectMany(f)

    let toTask (x: IObservable<'a>) = x.ToTask()

    type RxBuilderBase() =
        member _.Return(value) = pure' value
        member _.Zero() = Observable.Empty()
        member _.ReturnFrom(value) = value
        member _.Delay(f: unit -> IObservable<'a>) = f ()

    // TODO: 改为适配 FSharpPlus monad CE
    type RxMonadBuilder() =
        inherit RxBuilderBase()
        member _.Bind(m: IObservable<'a>, f: 'a -> IObservable<'b>) = m.SelectMany(f)
        member this.Combine(x: IObservable<'a>, y: IObservable<'a>) = this.Bind(x, (fun _ -> y))

        member this.For(xs: seq<'a>, f: 'a -> IObservable<'a>) =
            Seq.fold (fun s x -> this.Combine(s, f x)) (this.Zero()) xs

    type RxMergeBuilder() =
        inherit RxBuilderBase()
        member _.Bind(m: IObservable<'a>, f: 'a -> IObservable<'b>) = m.Select(f).Merge()

    type RxSwitchBuilder() =
        inherit RxBuilderBase()
        member _.Bind(m: IObservable<'a>, f: 'a -> IObservable<'b>) = m.Select(f).Switch()

    let rx = RxMonadBuilder()

    type RxObservable<'A>(value: IObservable<'A>) =
        member _.Value = value
        static member Map(x: RxObservable<'a>, f: 'a -> 'b) : RxObservable<'b> = RxObservable(x.Value.Select(f))

        static member Return(x: 'a) : RxObservable<'a> = RxObservable(Observable.Return(x))

        static member (>>=)(x: RxObservable<'a>, f: 'a -> RxObservable<'b>) : RxObservable<'b> =
            RxObservable(x.Value.SelectMany(f >> fun x -> x.Value))

    let inj (x: IObservable<'a>) = RxObservable(x)
    let prj (x: RxObservable<'a>) = x.Value
    let inline isoRx x = x |> Lens.iso inj prj

    type Algebra() =
        static member Inj x : hkt<Algebra, 'a> = { Value = x } :> _
        static member Prj(x: hkt<Algebra, 'a>) : IObservable<'a> = (x :?> Carrier<'a>).Value

        interface functor<Algebra> with
            member _.map f fa =
                Algebra.Inj <| (Algebra.Prj fa).Select(f)

    and Carrier<'a> =
        { Value: IObservable<'a> }
        interface hkt<Algebra, 'a>

    let runHktFreeMerge (x: HKFree.Free<Algebra, 'a>) = ()

module RxHttp =
    open System.Net.Http
    open Newtonsoft.Json
    open System.Text
    open System.Threading
    open FSharpPlus
    open FSharpPlus.Data

    type ClientFactory = unit -> HttpClient

    type IHttpApi<'a> =
        abstract member Run : clientFactory: ClientFactory -> IObservable<'a>

    let namedClientFactory name (factory: IHttpClientFactory) : ClientFactory = fun _ -> factory.CreateClient(name)

    let getJson<'a> (clientFactory: ClientFactory) (uri: Uri) =
        Observable.FromAsync
            (fun (cancel: CancellationToken) ->
                async {
                    use client = clientFactory ()
                    use! msg = client.GetAsync(uri, cancel) |> Async.AwaitTask
                    msg.EnsureSuccessStatusCode() |> ignore

                    let! body =
                        msg.Content.ReadAsStringAsync(cancel)
                        |> Async.AwaitTask

                    return JsonConvert.DeserializeObject<'a>(body)
                }
                |> Async.StartAsTask)

    let postJsonR (clientName: string) (uri: Uri) x : Reader<IHttpClientFactory, IObservable<HttpResponseMessage>> =
        monad {
            let! f = Reader.ask

            let makeContent () =
                let body = JsonConvert.SerializeObject(x)
                new StringContent(body, Encoding.UTF8, "application/json")

            let makeRequest (client: HttpClient) content =
                Observable.FromAsync(fun (cancel: CancellationToken) -> client.PostAsync(uri, content, cancel))

            Observable.Using(
                makeContent,
                fun content ->
                    let c = f.CreateClient clientName
                    makeRequest c content
            )
        }

    let postJson (clientFactory: ClientFactory) (uri: Uri) x =
        let makeContent () =
            let body = JsonConvert.SerializeObject(x)
            new StringContent(body, Encoding.UTF8, "application/json")

        let makeRequest content (client: HttpClient) =
            Observable.FromAsync(fun (cancel: CancellationToken) -> client.PostAsync(uri, content, cancel))

        Observable.Using(makeContent, (fun content -> Observable.Using(clientFactory, (makeRequest content))))

    let postEmpty (clientFactory: ClientFactory) (uri: Uri) =
        Observable.FromAsync
            (fun cancel ->
                async {
                    use client = clientFactory ()

                    return!
                        client.PostAsync(uri, null, cancel)
                        |> Async.AwaitTask
                }
                |> Async.StartAsTask)

    let postEmptyReader (uri: Uri) (createClient: IHttpClientFactory -> HttpClient) (factory: IHttpClientFactory) =
        Observable.FromAsync
            (fun cancel ->
                async {
                    use client = createClient factory

                    return!
                        client.PostAsync(uri, null, cancel)
                        |> Async.AwaitTask
                }
                |> Async.StartAsTask)

    let delete (clientFactory: unit -> HttpClient) (uri: Uri) =
        Observable.FromAsync
            (fun cancel ->
                async {
                    use client = clientFactory ()
                    return! client.DeleteAsync(uri, cancel) |> Async.AwaitTask
                }
                |> Async.StartAsTask)

    let deleteR (clientName: string) (uri: Uri) : Reader<IHttpClientFactory, IObservable<HttpResponseMessage>> =
        monad {
            let! f = Reader.ask
            let c = f.CreateClient(clientName)
            Rx.fromAsync (fun token -> c.DeleteAsync(uri, token))
        }

    let ensureSuccessStatusCode (r: IObservable<HttpResponseMessage>) =
        r.Select(fun x -> x.EnsureSuccessStatusCode())

    let ensureActionSucceedAndIgnoreResult (r: IObservable<HttpResponseMessage>) =
        r
            .Do(fun x -> x.EnsureSuccessStatusCode() |> ignore)
            .Select(ignore)

    let readResponseContent (response: IObservable<HttpResponseMessage>) =
        response.SelectMany(fun r -> Observable.FromAsync(fun cancel -> r.Content.ReadAsStringAsync(cancel)))

module RxResult =

    let pure' value = value |> Ok |> Rx.pure'

    type RxResultBuilder() =
        member _.Return(value) = Observable.Return(Ok(value))
        member x.Zero() = x.Return(())
        member _.ReturnFrom(value) = value

        // TODO: figure out consistent implementation of Bind and Combine
        member _.Bind(m: IObservable<Result<'a, 'e>>, f: 'a -> IObservable<Result<'b, 'e>>) =
            m.TakeLast(1)
            |> map
                (fun r ->
                    match r with
                    | Error (e) -> Observable.Return(Error e)
                    | Ok a -> f a)
            |> Rx.switchAll

        member x.Combine(a: IObservable<Result<'a, 'e>>, b: IObservable<Result<'a, 'e>>) =
            Rx.concat a b
            |> Rx.takeUntil
                (fun x ->
                    match x with
                    | Ok _ -> false
                    | Error _ -> true)
        //Rx.concat a (x.Bind(a, fun _ -> b))

        member _.Delay(f: unit -> IObservable<Result<'a, 'e>>) = f ()

        member x.For(ms: seq<'a>, f: 'a -> IObservable<Result<'b, 'e>>) =
            let h = Seq.tryHead ms

            match h with
            | None -> Observable.Empty()
            | Some m ->
                let rest = Seq.tail ms
                x.Combine(f m, x.For(rest, f))



    let rxResult = RxResultBuilder()
    let fromAsyncResult (scheduler: IScheduler) (f: unit -> Task<Result<'a, 'e>>) = Observable.FromAsync(f, scheduler)
    let ignore' (x: IObservable<'a>) = Rx.mapTo (Ok()) x
