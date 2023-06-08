module HKT

type hkt<'f, 'a> =
    interface
    end

type point<'f> =
    abstract member pure' : 'a -> hkt<'f, 'a>

type functor<'f> =
    abstract member map : ('a -> 'b) -> hkt<'f, 'a> -> hkt<'f, 'b>

type apply<'f> =
    inherit functor<'f>
    abstract member map2 : ('a -> 'b -> 'c) -> hkt<'f, 'a> -> hkt<'f, 'b> -> hkt<'f, 'c>

type applicative<'f> =
    inherit point<'f>
    inherit apply<'f>

type monad<'f> =
    inherit applicative<'f>
    abstract member bind : ('a -> hkt<'f, 'b>) -> hkt<'f, 'a> -> hkt<'f, 'b>

type semigroup<'f> =
    abstract member append : hkt<'f, 'a> -> hkt<'f, 'a> -> hkt<'f, 'a>

type monoid<'f> =
    inherit semigroup<'f>
    abstract member zero : unit -> hkt<'f, 'a>

let inline inj<'o, ^f, 'a when ^f: (static member Inj : 'o -> hkt<'f, 'a>)> (o: 'o) : hkt<'f, 'a> =
    (^f: (static member Inj : 'o -> hkt<'f, 'a>) o)

let inline prj<'o, ^f, 'a when ^f: (static member Prj : hkt<'f, 'a> -> 'o)> (f: hkt<'f, 'a>) : 'o =
    (^f: (static member Prj : hkt<'f, 'a> -> 'o) f)

type Do<'M when 'M :> monad<'M>>(M: 'M) =
    member _.Bind(m: hkt<'M, 'a>, f: 'a -> hkt<'M, 'b>) = M.bind f m
    member _.Return(x: 'a) = M.pure' x
    member _.ReturnFrom(x: hkt<'M, 'a>) = x
