using BMD.Recon;
using HQLCache;

namespace BMD.Cache
{
    public class ImageCacheService
    {
        private readonly LRUCache<Guid, ReconImage> _doubleEnergyImageCache;
        public LRUCache<Guid, ReconImage> BmdImageCache => _doubleEnergyImageCache;
        public ImageCacheService(IConfiguration config) 
        {
            var doubleEnergyImageCacheCapacity = config.GetSection("Cache").GetValue<int>("DoubleEnergyImageCacheCapacity");

            _doubleEnergyImageCache = new LRUCache<Guid, ReconImage>(doubleEnergyImageCacheCapacity);
        }
        // public LRUCache<Guid, BmdImage> DoubleEnergyImageCache() {
        //     return _doubleEnergyImageCache;
        // }
    }

}
