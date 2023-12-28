using BMD.Activation;
using DataModel;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace BMD.Controllers.User.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly SignInManager<UserSchema.IdentityUser> _signInManager;
    private readonly UserManager<UserSchema.IdentityUser> _userManager;

    public UserController(
        SignInManager<UserSchema.IdentityUser> signInManager,
        UserManager<UserSchema.IdentityUser> userManager,
        ActivationService activationService)
    {
        _signInManager = signInManager;
        _userManager = userManager;
        ExternalLogins = _signInManager.GetExternalAuthenticationSchemesAsync().Result.ToList();
    }

    public List<AuthenticationScheme> ExternalLogins { get; set; }

    [HttpPost("check")]
    public async Task<IActionResult> Check()
    {
        var user = await _userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }

        return Ok();
    }

    [HttpPost("check-admin")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CheckAdmin()
    {
        var user = await _userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }
        return Ok();
    }

    public record RegisterUser
    {
        public required string UserName { get; init; }
        public required string Password { get; init; }
    }



    //TODO check user exist
    [HttpPost("register")]
    [Authorize(Roles = "Admin")]
    [ActivationAuthorization]
    public async Task<IActionResult> Register([FromBody] RegisterUser input)
    {
        var loginUser = await _userManager.GetUserAsync(User);

        if (loginUser is null)
        {
            return Unauthorized();
        }

        ExternalLogins = (await _signInManager.GetExternalAuthenticationSchemesAsync()).ToList();

        var user = new UserSchema.IdentityUser
        {
            Id = Guid.NewGuid(),
            UserName = input.UserName,
            ConcurrencyStamp = Guid.NewGuid().ToString(),
        };

        var userExist = await _userManager.FindByNameAsync(user.UserName);
        if (userExist != null)
        {
            return BadRequest("User Exist!");
        }

        var result = await _userManager.CreateAsync(user, input.Password);

        if (result.Succeeded)
        {

            if (_userManager.Options.SignIn.RequireConfirmedAccount)
            {
                return Content("RequireConfirmedAccount");
            }
            else
            {
                // await _signInManager.SignInAsync(user, isPersistent: false);
                return Ok();
            }
        }
        else
        {
            return Problem(JsonConvert.SerializeObject(result.Errors));
        }
    }

    public record LoginUser
    {
        public required string UserName { get; init; }
        public required string Password { get; init; }
        public required bool RememberMe { get; init; }

    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromForm] LoginUser input)
    {

        // This doesn't count login failures towards account lockout
        // To enable password failures to trigger account lockout, 
        // set lockoutOnFailure: true
        var result = await _signInManager.PasswordSignInAsync(input.UserName,
                           input.Password, input.RememberMe, lockoutOnFailure: true);
        if (result.Succeeded)
        {
            var user = await _userManager.FindByNameAsync(input.UserName) ?? throw new Exception("_userManager.FindByNameAsync is null");

            var role = await _userManager.GetRolesAsync(user);
            return Ok(role);
        }
        if (result.IsLockedOut)
        {
            return Problem("Account locked1");
        }
        else
        {
            return BadRequest("Invalid login attempt.");
        }
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var loginUser = await _userManager.GetUserAsync(User);

        if (loginUser is null)
        {
            return Unauthorized();
        }

        await _signInManager.SignOutAsync();

        return Ok();

    }


}

