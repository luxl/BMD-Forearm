using System.Security.Claims;
using BMD.Activation;
using DataModel;
using LinqToDB;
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
    private readonly ILogger<UserController> _logger;
    private readonly BmdDb _db;

    public UserController(
        SignInManager<UserSchema.IdentityUser> signInManager,
        UserManager<UserSchema.IdentityUser> userManager,
        ActivationService activationService, ILogger<UserController> logger, BmdDb db)
    {
        _signInManager = signInManager;
        _userManager = userManager;
        _logger = logger;
        _db = db;
        ExternalLogins = _signInManager.GetExternalAuthenticationSchemesAsync().Result.ToList();
    }

    public List<AuthenticationScheme> ExternalLogins { get; set; }

    [HttpPost("check")]
    public IActionResult Check()
    {
        return Ok();
    }

    [HttpPost("check-admin")]
    [Authorize(Roles = "Admin")]
    public IActionResult CheckAdmin()
    {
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

    public record LoginResponse
    {
        public required DateTimeOffset PwdUpdatedAt { get; init; }
        public required string[] UserRoles { get; init; }
    }

    [HttpPost("login")]
    [ProducesResponseType(StatusCodes.Status200OK, Type=typeof(LoginResponse))]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromForm] LoginUser input, BmdDb db)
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
            var pwdUpdatedAt = db.User.IdentityUsers.Where(x => x.Id == user.Id)
                .Select(x => x.PwdUpdatedAt).First();

            var loginResponse = new LoginResponse()
            {
                PwdUpdatedAt = pwdUpdatedAt,
                UserRoles = role.ToArray()
            };
            return Ok(loginResponse);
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
    [AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();

        return Ok();
    }

    public record ChangePasswordDto
    {
        public required string OldPassword { get; init; }
        public required string NewPassword { get; init; }
    }
    
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangeUserPassword([FromBody] ChangePasswordDto changePasswordDto, CancellationToken token)
    {
        var userId = HttpContext.User.Claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier);
        if (userId == null)
        {
            return Unauthorized("User not found");
        }
        
        var user = await _userManager.FindByIdAsync(userId.Value);
        if (user == null)
        {
            return BadRequest("User not found");
        }
        
        var result = await _userManager.ChangePasswordAsync(user, changePasswordDto.OldPassword, changePasswordDto.NewPassword);
        if (!result.Succeeded)
        {
            _logger.LogError($"change pwd failed: {result.Errors.First().Description}");
            return BadRequest(result.Errors.First().Description);
        }
        
        // 更新密码修改时间
        await _db.GetTable<UserSchema.IdentityUser>().Where(s => s.Id == user.Id)
            .Set(p => p.PwdUpdatedAt, DateTimeOffset.UtcNow).UpdateAsync(token: token);

        await _signInManager.RefreshSignInAsync(user);
        
        return Ok("Password changed successfully.");
    }
}

