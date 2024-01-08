namespace BMD;

public static class Utils
{
    public static bool IsUseSimulator(IConfiguration config)
    {
        var useSimulator = config.GetSection("Simulator").GetValue<bool?>("Use");
        return useSimulator switch
        {
            null => false,
            _ => (bool)useSimulator
        };
    }
}