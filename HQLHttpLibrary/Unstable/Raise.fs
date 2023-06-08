module HQLHttpLibrary.Raise
    let raise'<'a> (e : exn) =
        raise e
        new obj() :?> 'a
