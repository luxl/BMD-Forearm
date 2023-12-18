using LinqToDB;

namespace DataModel
{
    public static class Common
    {
        public static Task<T> FindSingleAsync<T>(this ITable<T> table, Func<T, bool> f, CancellationToken token = default) where T : notnull
        {
            return table.Where(f).AsQueryable().SingleAsync(token);
        }
    }
}
