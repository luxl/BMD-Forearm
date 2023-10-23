namespace BMD.Activation
{
    public enum ActivationState
    {
        Activated,
        Expired,
        Unactivated,
        Blocked,
        InvalidToken
    }

    public record ActivationStatus
    {
        public string? Subject { get; set; }
        public string? SerialNumber { get; set; }
        public ActivationState State { get; set; } = ActivationState.Unactivated;
        public DateTimeOffset? NotBeforeTime { get; set; }
        public DateTimeOffset? ExpirationTime { get; set; }
        public List<AdvanceFunctionality> AdvanceFunctionalities { get; set; } = new();
    };

    public enum AdvanceFunctionality
    {
        A,
        B,
        C,
        D,
        E
    }
}
