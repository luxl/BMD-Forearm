using LinqToDB;
using System.Linq.Dynamic.Core;
namespace Database.Tools
{
    public record PostDbFilterPage
    {
        public required int PageSize { get; init; }
        public required int PageIndex { get; init; }
    }
    public record FuzzyMap
    {
        public required string Key { get; init; }
        public required string Value { get; init; }
    }
    public record PostDbFilter
    {
        public string[]? Where { get; init; }
        public FuzzyMap[]? Fuzzy { get; init; }
        public string[]? OrderBy { get; init; }
        public PostDbFilterPage? Page { get; init; }

    }

    public static class DbFilter
    {
        public static IQueryable<A> StartFilter<A>(IQueryable<A> last, PostDbFilter postDbFilter)
        {

            var doWhere =
                postDbFilter.Where == null || postDbFilter.Where.Length == 0
                ? last
                : postDbFilter.Where.Aggregate(last, (prev, curr) => prev.Where(curr));

            var fuzzyExp =
                postDbFilter.Fuzzy == null || postDbFilter.Fuzzy.Length == 0 ? null : postDbFilter.Fuzzy.Aggregate("false", (prev, curr) =>
                {
                    var expSentence = $"{curr.Key}.Contains(\"{curr.Value}\")";
                    //var exp = getLambda(expSentence);
                    return $"{prev} || {expSentence}";
                });

            var doFuzzy = fuzzyExp == null ? doWhere : doWhere.Where(fuzzyExp);

            if (postDbFilter.OrderBy == null || postDbFilter.OrderBy.Length == 0)
            {
                return doFuzzy;
            }
            else
            {
                Console.WriteLine($"do f {postDbFilter.OrderBy.First()}");
                var doFirstOrder = doFuzzy.OrderBy(postDbFilter.OrderBy.First());
                var thenOrder = postDbFilter.OrderBy.Skip(1).Aggregate(doFirstOrder, (prev, curr) => prev.ThenBy(curr));
                return thenOrder;
            }
        }
    }
}
