using DataModel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;

namespace BMD.Controllers.User
{
    public class EnsureUserNotNullRequierement : IAuthorizationRequirement
    {
    }

    public class EnsureUserNotNullHandler(IServiceScopeFactory serviceScopeFactory) : AuthorizationHandler<EnsureUserNotNullRequierement>
    {
        protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, EnsureUserNotNullRequierement requirement)
        {
            using var manager = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<UserManager<UserSchema.IdentityUser>>();

            var user = await manager.GetUserAsync(context.User);

            if (user is not null) 
            {
                context.Succeed(requirement);
            }
        }
    }
}
