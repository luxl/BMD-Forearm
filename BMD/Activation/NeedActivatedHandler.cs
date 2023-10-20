using Microsoft.AspNetCore.Authorization;

namespace BMD.Activation
{
    public class NeedActivatedHandler : AuthorizationHandler<ActivationRequirement>
    {
        protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, ActivationRequirement requirement)
        {
            if (ActivationService.Status.IsActivated() == requirement.Activated)
            {
                if (requirement.Activated)
                {
                    if (requirement.AdvancedFunctionalities == null || !requirement.AdvancedFunctionalities.Except(ActivationService.Status.AdvanceFunctionalities).Any())
                    {
                        context.Succeed(requirement);
                    }
                }
                else
                {
                    context.Succeed(requirement);
                }
            }

            return Task.CompletedTask;
        }
    }
}
