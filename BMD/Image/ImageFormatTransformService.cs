using BigGustave;
using System.Numerics;

namespace BMD.Image
{
    public class ImageFormatTransformService
    {
        public ImageFormatTransformService() { }


        // high is shape z width is shape x

        public async Task<byte[]> ToPNG(short[] rawData, float lowerWindow, float upperWindow, int high, int width, CancellationToken cancel = default)
        {
            var ratio = lowerWindow * 255 / upperWindow;

            var getPixel = (float n) => (byte)(n * ratio);
            
            var builder = PngBuilder.Create(width, high, false);
            
            for(int i = 0; i < width; ++i)
            {
                for(int j = 0; j < high; ++j)
                {
                    var val = getPixel(rawData[i * high + j]);

                    builder.SetPixel(val, val, val, i + 1, j + 1);
                }
            };

            using (var memory = new MemoryStream())
            {
                builder.Save(memory);

                return await memory.ToArrayAsync();
            }
        }
    }
}
