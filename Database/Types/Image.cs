namespace DataModel.Types
{
    public enum ImageRoiType
    {
        Test
    }

    public static class ImageRoiTypeExtension
    {
        public static string StringValue(this ImageRoiType roiType)
        {
            return
                roiType switch
                {
                    ImageRoiType.Test => "Test",
                    _ => throw new ArgumentException("Invalid ImageRoiType", nameof(roiType)),
                };
        }
    }

    public enum ImageDataType
    {
        Test
    }

    public static class ImageDataTypeExtension
    {
        public static string StringValue(this ImageDataType imgDataType)
        {
            return
                imgDataType switch
                {
                    ImageDataType.Test => "Test",
                    _ => throw new ArgumentException("Invalid BlobType", nameof(imgDataType)),
                };
        }
    }
}
