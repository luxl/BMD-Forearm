using Microsoft.FSharp.Core;

namespace BMD.CommonLib
{
    public static class FsharpOp
    {
        public static bool IsSome<T>(this FSharpOption<T> option)
        {
            return FSharpOption<T>.get_IsSome(option);
        }

        public static bool IsNone<T>(this FSharpOption<T> option)
        {
            return FSharpOption<T>.get_IsNone(option);
        }

        public static int GetTag<T>(this FSharpOption<T> option)
        {
            return FSharpOption<T>.GetTag(option);
        }
    }
}
