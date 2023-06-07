namespace DataModel.Types
{
    public enum BlobType
    {
        Test
    }
    
    public static class BlobTypeExtension
    {
        public static string StringValue(this BlobType  blobType)
        {
            return
                blobType switch
                {
                    BlobType.Test => "Test",
                    _ => throw new ArgumentException("Invalid BlobType", nameof(blobType)),
                };
        }
    }

}
