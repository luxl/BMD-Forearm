using Microsoft.AspNetCore.Authorization;

namespace BMD.Activation
{
    public class ActivationRequirement : IAuthorizationRequirement
    {
        public bool Activated { get; private set; }
        public List<AdvanceFunctionality>? AdvancedFunctionalities { get; init; }

        public ActivationRequirement() 
        { 
            Activated = true;
        }

        public ActivationRequirement(bool activated)
        {
            Activated = activated;
        }

        public ActivationRequirement(AdvanceFunctionality function)
        {
            Activated = true;
            AdvancedFunctionalities = new List<AdvanceFunctionality> { function };
        }
        public ActivationRequirement(List<AdvanceFunctionality> functionList)
        {
            Activated = true;
            AdvancedFunctionalities = functionList;
        }

    }
}
