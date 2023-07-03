using DataModel;
using LinqToDB;
using System.Linq.Dynamic.Core;
using System.Reflection.PortableExecutable;
using System.Threading.Channels;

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
    public record DbPage<T>
    {
        public required int TotalCount  { get; init; }

        public required int TotalPage { get; init; }
        public required T Value { get; init; }
    }

    public static class DbFilter
    {
        public static async Task<DbPage<T[]>> ApplyFilter<T>(IQueryable<T> listToFilter, PostDbFilter postDbFilter, Func<IQueryable<T>, IOrderedQueryable<T>>? defaultOrder, CancellationToken cancel = default)
        {
            var filteredList = StartFilter(listToFilter, postDbFilter);

            var applyOrderIfNoOrder = 
                postDbFilter.OrderBy == null
                    ? defaultOrder == null
                        ? filteredList    
                        : defaultOrder(filteredList) 
                    : filteredList;

            var totalLen = await applyOrderIfNoOrder.CountAsync(cancel);

            var filteredListArray = applyOrderIfNoOrder;

            var totalPage = 
                postDbFilter.Page == null 
                ? 1 
                : (totalLen / postDbFilter.Page.PageSize) + (totalLen % postDbFilter.Page.PageSize > 0 ? 1 : 0);

            var targetPage = 
                postDbFilter.Page == null 
                ? filteredListArray 
                : filteredListArray.Skip((postDbFilter.Page.PageIndex - 1) * postDbFilter.Page.PageSize).Take(postDbFilter.Page.PageSize);

            var targetPageArray = await targetPage.ToArrayAsync(cancel);

            return new DbPage<T[]>
            {
                TotalCount = totalLen,
                TotalPage = totalPage,
                Value = targetPageArray
            };
        }


        public static IQueryable<A> StartFilter<A>(IQueryable<A> last, PostDbFilter postDbFilter)
        {

            var doWhere =
                postDbFilter.Where == null || postDbFilter.Where.Length == 0
                ? last
                : postDbFilter.Where.Aggregate(last, (prev, curr) => prev.Where(curr));

            var fuzzyExp =
                postDbFilter.Fuzzy == null || postDbFilter.Fuzzy.Length == 0 ? null : postDbFilter.Fuzzy.Aggregate("false", (prev, curr) =>
                {
                    var expSentence = $"{curr.Key}.toString().Contains(\"{curr.Value}\")";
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
                var doFirstOrder = doFuzzy.OrderBy(postDbFilter.OrderBy.First());
                var thenOrder = postDbFilter.OrderBy.Skip(1).Aggregate(doFirstOrder, (prev, curr) => prev.ThenBy(curr));
                return thenOrder;
            }
        }
    }
}
