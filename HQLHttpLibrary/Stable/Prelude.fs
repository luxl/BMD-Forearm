module HQLHttpLibrary.Prelude

let inline const' x = fun _ -> x
let inline flip f x y = f y x
