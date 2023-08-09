using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;

namespace HQLCache
{
    public static class Extension
    {
        public static void UseHQlMemoryCache<V>(this IServiceCollection services, Func<MemoryCacheOptions, MemoryCacheOptions> optionSetter)
        {
            services.AddSingleton<HQLCacheService<V>>(m =>
            {
                var op = new MemoryCacheOptions();
                var cache = new MemoryCache(optionSetter(op));
                return new HQLCacheService<V>(cache);
            });
        }

        public static void UseHQlMemoryCache<K, V>(this IServiceCollection services, Func<MemoryCacheOptions, MemoryCacheOptions> optionSetter, Func<K, string> keyParser) where K : notnull
        {
            services.AddSingleton<HQLCacheService<K, V>>(m =>
            {
                var op = new MemoryCacheOptions();
                var cache = new MemoryCache(optionSetter(op));
                return new HQLCacheService<K, V>(cache, keyParser);
            });
        }

        public static void UseLRUCache<K,V>(this IServiceCollection services, int size) where K : notnull
        {
            services.AddSingleton<LRUCache<K,V>>(m =>
            {
                return new LRUCache<K,V>(size);
            });
        }
    }
}
