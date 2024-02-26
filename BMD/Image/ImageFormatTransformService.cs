using BigGustave;

namespace BMD.Image
{
    public class ImageFormatTransformService
    {
        public ImageFormatTransformService() { }


        // high is shape z width is shape x

        public async Task<Stream> ToPNG(float[] rawData, float lowerWindow, float upperWindow, int high, int width, CancellationToken cancel = default)
        {
            // may be we can sub-sample the original data first
            var builder = PngBuilder.Create(width, high, false);

            for (int i = 0; i < high; i += 1)
            {
                for (int j = 0; j < width; j += 1)
                {
                    // 反色，用upperWindow - 当前像素值
                    var currVal = upperWindow - rawData[i * width + j];

                    var val = (byte)((currVal - lowerWindow) * 255.0f / (upperWindow - lowerWindow));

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
