using DataModel;
using LinqToDB;
using System.Collections;
using System.Linq;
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

    //TODO : Merge two fuzzy 
    // make Key a list of string as target to fuzzy search
    // make Value a list of string 
    public record FuzzyMap
    {
        public required string Key { get; init; }
        public required string Value { get; init; }
    }
    public record PostDbFilter
    {
        public string[]? Where { get; init; }
        //TODO : Merge two fuzzy 
        public FuzzyMap[]? Fuzzy { get; init; }
        public string? FuzzyAll { get; init; }
        public string[]? OrderBy { get; init; }
        public PostDbFilterPage? Page { get; init; }

    }
    public record DbPage<T> where T : IEnumerable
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
        private static IQueryable<A> ApplyWhere<A>(this IQueryable<A> last, PostDbFilter postDbFilter) => 
            postDbFilter.Where == null || postDbFilter.Where.Length == 0
               ? last
               : postDbFilter.Where.Aggregate(last, (prev, curr) => prev.Where(curr));

        private static IQueryable<A> ApplyFuzzy<A>(this IQueryable<A> last, PostDbFilter postDbFilter)
        {
            var fuzzyExp =
                postDbFilter.Fuzzy == null || postDbFilter.Fuzzy.Length == 0 ? null : postDbFilter.Fuzzy.Aggregate("true", (prev, curr) =>
                {
                    var expSentence = $"{curr.Key}.toString().Contains(\"{curr.Value}\")";
                    //var exp = getLambda(expSentence);
                    return $"{prev} && {expSentence}";
                });

            var doFuzzy = fuzzyExp == null ? last : last.Where(fuzzyExp);
            return doFuzzy;
        }
        private static IQueryable<A> ApplyFuzzyAll<A>(this IQueryable<A> last, PostDbFilter postDbFilter)
        {
            if(postDbFilter.FuzzyAll == null)
            {
                return last;
            }

            var aTypeProperties = typeof(A).GetProperties();

            var fuzzyKeys = postDbFilter.FuzzyAll.Split(" ");

            var x =
                last
                    .Select(a => aTypeProperties.Aggregate("",(l,c) => l + " " + c.GetValue(a).ToString()))
                    .Select(a => fuzzyKeys.Where(k => !a.Contains(k))).ToArray();

            var result =
                last
                    .AsEnumerable()
                    .Where(a =>
                    {
                        var fullText = aTypeProperties.Aggregate("", (l, c) => l + " " + c.GetValue(a).ToString());
                        return
                            !fuzzyKeys
                                .Where(k => !fullText.Contains(k))
                                .Any();
                    });

            return result.AsQueryable();
        }
        private static IQueryable<A> ApplyOrder<A>(this IQueryable<A> last, PostDbFilter postDbFilter)
        {
            if (postDbFilter.OrderBy == null || postDbFilter.OrderBy.Length == 0)
            {
                return last;
            }
            else
            {
                var doFirstOrder = last.OrderBy(postDbFilter.OrderBy.First());
                var thenOrder = postDbFilter.OrderBy.Skip(1).Aggregate(doFirstOrder, (prev, curr) => prev.ThenBy(curr));
                return thenOrder;
            }
        }


        public static IQueryable<A> StartFilter<A>(IQueryable<A> last, PostDbFilter postDbFilter)
        { 
            return
                last
                    .ApplyWhere(postDbFilter)
                    .ApplyFuzzy(postDbFilter)
                    .ApplyFuzzyAll(postDbFilter)
                    .ApplyOrder(postDbFilter);
        }
    }
}
