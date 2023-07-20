using BigGustave;
using System.Numerics;

namespace BMD.Image
{
    public class ImageFormatTransformService
    {
        public ImageFormatTransformService() { }


        // high is shape z width is shape x

        public Stream ToPNG(short[] rawData, float lowerWindow, float upperWindow, int high, int width, CancellationToken cancel = default)
        {
            var getPixel = (short n) => (byte)((n - lowerWindow) * 255 / (upperWindow - lowerWindow));

            var builder = PngBuilder.Create(width, high, false);


            for(int i = 0; i < high; ++i)
            {
                for(int j = 0; j < width; ++j)
                {
                    var currVal = rawData[i * width + j];

                    var val = getPixel(currVal);

                    builder.SetPixel(val, val, val, j, i);
                }
            };

            var memory = new MemoryStream();
                builder.Save(memory);

            memory.Position = 0;

            return memory;
        }
    }
}
