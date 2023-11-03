namespace HQLCache
{
    using Microsoft.FSharp.Core;
    using System.Collections.Generic;

    public class LRUCache<K,V> where K : notnull
    {
        private int _capacity;
        private Dictionary<K, (LinkedListNode<K> node, V value)> _cache;
        private LinkedList<K> _list;

        public LRUCache(int capacity)
        {
            _capacity = capacity;
            _cache = new Dictionary<K, (LinkedListNode<K> node, V value)>(capacity);
            _list = new LinkedList<K>();
        }

        public bool ContainsKey(K key)
        {
            return _cache.ContainsKey(key);
        }

        public FSharpOption<V> Get(K key) 
        {
            if (!ContainsKey(key))
            {
                return FSharpOption<V>.None;
            }

            var node = _cache[key];
            lock (_list)
            {
                _list.Remove(node.node);
                _list.AddFirst(node.node);
            }
            return FSharpOption<V>.Some(node.value);
        }

        public V TryGet(K key)
        {
            if (!ContainsKey(key))
            {
                throw new Exception($"LRUCache with key {key} not exist");
            }

            var node = _cache[key];
            lock (_list)
            {
                _list.Remove(node.node);
                _list.AddFirst(node.node);
            }

            return node.value;
        }

        public void Set(K key, V value)
        {
            lock (_list)
            {
                if (_cache.ContainsKey(key))
                {
                    var node = _cache[key];
                    _list.Remove(node.node);
                    _list.AddFirst(node.node);

                    _cache[key] = (node.node, value);
                }
                else
                {
                    if (_cache.Count >= _capacity)
                    {
                        var removeKey = _list.Last!.Value;
                        _cache.Remove(removeKey);
                        _list.RemoveLast();
                    }

                    // add cache
                    _cache.Add(key, (_list.AddFirst(key), value));
                }
            }
        }
    }
}
