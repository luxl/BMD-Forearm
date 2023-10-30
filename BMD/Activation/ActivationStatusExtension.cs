namespace BMD.Activation
{
    public static class ActivationStatusExtension
    {
        public static bool IsActivated(this ActivationStatus status)
        {
            return status.State == ActivationState.Activated;
        }
    }
}
