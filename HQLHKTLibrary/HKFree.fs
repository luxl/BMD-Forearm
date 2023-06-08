module HKFree

open HKT

type Carrier<'f, 'a when 'f :> functor<'f>> =
    | Pure' of 'a
    | Free' of hkt<'f, Carrier<'f, 'a>>
    interface hkt<hkt<FreeMSig, 'f>, 'a>

and FreeMonadAlgebra<'f when 'f :> functor<'f>>(F: 'f) =
    let point =
        { new point<hkt<FreeMSig, 'f>> with
            member _.pure' x = Pure' x :> _ }

    let functor =
        { new functor<hkt<FreeMSig, 'f>> with
            member this.map (f: 'a -> 'b) fa =
                match FreeMSig.Prj fa with
                | Pure' x -> f x |> Pure' |> FreeMSig.Inj
                | Free' p ->
                    p
                    |> F.map (FreeMSig.Inj >> (this.map f) >> FreeMSig.Prj)
                    |> (Free' >> FreeMSig.Inj) }

    let apply =
        { new apply<hkt<FreeMSig, 'f>> with
            member _.map f fa = functor.map f fa

            member x.map2 f fa fb =
                let fa' = FreeMSig.Prj fa
                let fb' = FreeMSig.Prj fb

                match fa', fb' with
                | Pure' a, Pure' b -> f a b |> Pure' |> FreeMSig.Inj
                | Pure' a, Free' pb ->
                    F.map (x.map (f a) >> FreeMSig.Prj) pb
                    |> (Free' >> FreeMSig.Inj)
                | Free' pa, _ ->
                    pa
                    |> F.map (
                        FreeMSig.Inj
                        >> (fun a -> x.map2 f a fb)
                        >> FreeMSig.Prj
                    )
                    |> (Free' >> FreeMSig.Inj) }

    let applicative =
        { new applicative<hkt<FreeMSig, 'f>> with
            member _.pure' x = point.pure' x
            member _.map f fa = apply.map f fa
            member _.map2 f fa fb = apply.map2 f fa fb }

    let monad =
        { new monad<hkt<FreeMSig, 'f>> with
            member this.bind f ma =
                match FreeMSig.Prj ma with
                | Pure' x -> f x
                | Free' fx ->
                    F.map (FreeMSig.Inj >> this.bind f >> FreeMSig.Prj) fx
                    |> (Free' >> FreeMSig.Inj)

            member _.map2 f fa fb = applicative.map2 f fa fb
            member _.map f fa = applicative.map f fa
            member _.pure' x = applicative.pure' x }

    member _.Point = point
    member _.Functor = functor
    member _.Apply = apply
    member _.Applicative = applicative
    member _.Monad = monad
    member _.pure' x = monad.pure' x

    member _.free p =
        (F.map FreeMSig.Prj p) |> Free' |> FreeMSig.Inj

    member this.liftF x = this.free (F.map this.pure' x)

    member _.Match x fPure fFree =
        match FreeMSig.Prj x with
        | Pure' x -> fPure x
        | Free' p -> fFree <| F.map FreeMSig.Inj p


    member this.foldFree<'f, 'm when 'f :> functor<'f> and 'm :> monad<'m>> (folder: IFreeFolder<'f, 'm>) x =
        match FreeMSig.Prj x with
        | Pure' x -> folder.monad.pure' x
        | Free' p ->
            folder.visit p
            |> folder.monad.bind (this.foldFree folder)

and FreeMSig() =
    static member Inj<'f, 'a when 'f :> functor<'f>>(x: Carrier<'f, 'a>) : hkt<hkt<FreeMSig, 'f>, 'a> = x :> _
    static member Prj<'f, 'a when 'f :> functor<'f>>(x: hkt<hkt<FreeMSig, 'f>, 'a>) : Carrier<'f, 'a> = x :?> _
    static member Apply<'f when 'f :> functor<'f>>(F: 'f) = FreeMonadAlgebra(F)

and IFreeFolder<'f, 'm when 'f :> functor<'f> and 'm :> monad<'m>> =
    abstract member visit<'a> : hkt<'f, 'a> -> hkt<'m, 'a>
    abstract member monad : monad<'m>

type Free<'f, 'a when 'f :> functor<'f>> = hkt<hkt<FreeMSig, 'f>, 'a>

//////////////////////////////////////////////////////////////////////////////////////////////////////////////

module HKOption =

    type OptionSig() =
        static member Inj<'a>(x: option<'a>) : hkt<OptionSig, 'a> = { Value = x } :> _
        static member Prj<'a>(x: hkt<OptionSig, 'a>) = (x :?> Carrier<'a>).Value

        interface monad<OptionSig> with
            member _.bind<'a, 'b> (f: 'a -> hkt<OptionSig, 'b>) (ma: hkt<OptionSig, 'a>) : hkt<OptionSig, 'b> =
                prj ma |> Option.bind (f >> prj) |> inj

            member _.map2 f ma mb =
                let a = prj ma
                let b = prj mb
                Option.map2 f a b |> inj

            member _.map f fa = prj fa |> Option.map f |> inj

            member _.pure' x = inj <| Some x

    and Carrier<'a> =
        { Value: option<'a> }
        interface hkt<OptionSig, 'a>

    let algebra = OptionSig()
    let some x = OptionSig.Inj(Some x)
    let inline none<'a> : hkt<OptionSig, 'a> = None |> OptionSig.Inj

//////////////////////////////////////////////////////////////////////////////////////////////////////////////

module TestHKT =
    let x = Some 1
    let y = Some 2

    let test () =
        let u =
            Do(HKOption.OptionSig()) {
                let! x' = inj x
                let! y' = inj y
                return x' + y'
            }

        printf $"%A{prj u}"
