using Microsoft.Extensions.Caching.Memory;

namespace HQLCache
{
    public interface IHQLCacheService<K, V>
    {
        V Add(K key, V value);
        V? Get(K key);
        void Remove(K key);
        void Clear();
        int Count();
    }

    public class HQLCacheService<K, V> : IHQLCacheService<K, V> where K : notnull
    {
        private MemoryCache cache;
        private Func<K, string> keyParser;

        public HQLCacheService(MemoryCache cache, Func<K, string> keyParser)
        {
            this.cache = cache;
            this.keyParser = keyParser;
        }

        public V Add(K key, V value)
        {
            var options = new MemoryCacheEntryOptions().SetSize(1);
            return cache.Set(keyParser(key), value, options);
        }

        public void Clear()
        {
            cache.Clear();
        }

        public V? Get(K key)
        {
            return (V?)cache.Get(keyParser(key));
        }

        public void Remove(K key)
        {
            cache.Remove(keyParser(key));
        }

        public int Count()
        {
            return cache.Count;
        }
    }

    public class HQLCacheService<V> : IHQLCacheService<string, V>
    {
        private MemoryCache cache;

        public HQLCacheService(MemoryCache cache)
        {
            this.cache = cache;
        }

        public V Add(string key, V value)
        {
            var options = new MemoryCacheEntryOptions().SetSize(1);
            return cache.Set(key, value, options);
        }

        public void Clear()
        {
            cache.Clear();
        }

        public V? Get(string key)
        {
            return (V?)cache.Get(key);
        }

        public void Remove(string key)
        {
            cache.Remove(key);
        }
        public int Count()
        {
            return cache.Count;
        }
    }
}
