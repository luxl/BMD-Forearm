using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Activation
{
    public class ActivationAuthorizationAttribute : Attribute, IAuthorizationFilter
    {
        private readonly IEnumerable<AdvanceFunctionality>? advanceFunctionalities;

        public ActivationAuthorizationAttribute() { }
        public ActivationAuthorizationAttribute(AdvanceFunctionality advanceFunctionality) 
        {
            advanceFunctionalities = new AdvanceFunctionality[] { advanceFunctionality };
        }
        public ActivationAuthorizationAttribute(IEnumerable<AdvanceFunctionality> advanceFunctionalities) 
        {
            this.advanceFunctionalities = advanceFunctionalities;
        }

        public void OnAuthorization(AuthorizationFilterContext context)
        {
            if (!ActivationService.Status.IsActivated())
            {
                context.Result = new ObjectResult($"Product are {ActivationService.Status.State}.")
                {
                    StatusCode = 403
                };
            }
            else
            {
                if (advanceFunctionalities != null && advanceFunctionalities.Except(ActivationService.Status.AdvanceFunctionalities).Any())
                {
                    context.Result = new ObjectResult($"Advance function not activated")
                    {
                        StatusCode = 403
                    };
                }
            }
        }
    }
}
