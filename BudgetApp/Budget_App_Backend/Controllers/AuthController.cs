using System.Security.Claims;
using System.Text.RegularExpressions;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public partial class AuthController : ControllerBase
{
    private const int MinPasswordLength = 8;

    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasher<User> _passwordHasher;

    public AuthController(IUserRepository userRepository, IPasswordHasher<User> passwordHasher)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(AuthRequest request)
    {
        string username = request.Username.Trim();

        if (!UsernamePattern().IsMatch(username))
            return BadRequest(new { message = "Username must be 3-30 letters, numbers, or underscores." });

        if (request.Password.Length < MinPasswordLength)
            return BadRequest(new { message = $"Password must be at least {MinPasswordLength} characters." });

        if (_userRepository.GetByUsername(username) != null)
            return Conflict(new { message = "That username is taken." });

        // The hasher adds a random salt, so two people with the same password get different hashes.
        string hash = Hash(request.Password);
        string recoveryCode = RecoveryCode.Create();
        User user = _userRepository.CreateUser(username, hash, Hash(RecoveryCode.Clean(recoveryCode)));

        await SignIn(user);
        // The only time the code is ever sent. After this, only its hash exists.
        return Ok(new { username = user.Username, recoveryCode });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(AuthRequest request)
    {
        User? user = _userRepository.GetByUsername(request.Username.Trim());

        // Same message whether the username or the password is wrong,
        // so the form doesn't reveal which usernames exist.
        if (user == null ||
            !Matches(user.PasswordHash, request.Password))
        {
            return Unauthorized(new { message = "Wrong username or password." });
        }

        await SignIn(user);
        return Ok(new { username = user.Username });
    }

    // Getting back in after a forgotten password.
    [HttpPost("reset")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        if (request.NewPassword.Length < MinPasswordLength)
            return BadRequest(new { message = $"Password must be at least {MinPasswordLength} characters." });

        User? user = _userRepository.GetByUsername(request.Username.Trim());

        // One message for every failure, so this form doesn't reveal which usernames exist either.
        if (user?.RecoveryHash == null || !Matches(user.RecoveryHash, RecoveryCode.Clean(request.RecoveryCode)))
            return BadRequest(new { message = "That username and recovery code don't match." });

        // Each code works once, so hand out a new one.
        string newCode = RecoveryCode.Create();
        bool changed = _userRepository.ResetPassword(
            user.Id, Hash(request.NewPassword), user.RecoveryHash, Hash(RecoveryCode.Clean(newCode)));
        if (!changed) return BadRequest(new { message = "That username and recovery code don't match." });

        await SignIn(user);
        return Ok(new { username = user.Username, recoveryCode = newCode });
    }

    [Authorize]
    [HttpPut("password")]
    public IActionResult ChangePassword(ChangePasswordRequest request)
    {
        if (request.NewPassword.Length < MinPasswordLength)
            return BadRequest(new { message = $"Password must be at least {MinPasswordLength} characters." });

        User? user = _userRepository.GetById(User.GetUserId());
        if (user == null || !Matches(user.PasswordHash, request.CurrentPassword))
            return BadRequest(new { message = "Your current password is wrong." });

        _userRepository.SetPassword(user.Id, Hash(request.NewPassword));
        return NoContent();
    }

    // Asks for the password, so someone at an unlocked screen can't make a code to get back in later.
    [Authorize]
    [HttpPost("recovery-code")]
    public IActionResult CreateRecoveryCode(PasswordRequest request)
    {
        User? user = _userRepository.GetById(User.GetUserId());
        if (user == null || !Matches(user.PasswordHash, request.Password))
            return BadRequest(new { message = "Your password is wrong." });

        string code = RecoveryCode.Create();
        _userRepository.SetRecoveryHash(user.Id, Hash(RecoveryCode.Clean(code)));
        return Ok(new { recoveryCode = code });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    // The frontend calls this to ask "is someone logged in?"
    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        // A cookie can outlive its account, for example after an older backup is restored.
        User? user = _userRepository.GetById(User.GetUserId());
        return user == null
            ? Unauthorized()
            : Ok(new { username = user.Username, hasRecoveryCode = user.RecoveryHash != null });
    }

    // The hasher never looks at the user object, so an empty one is fine.
    private string Hash(string secret) => _passwordHasher.HashPassword(new User(), secret);

    private bool Matches(string hash, string secret) =>
        _passwordHasher.VerifyHashedPassword(new User(), hash, secret) != PasswordVerificationResult.Failed;

    private Task SignIn(User user)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Username),
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);

        // IsPersistent = false: the cookie dies when the app closes, so every launch asks for a login.
        return HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = false });
    }

    [GeneratedRegex("^[A-Za-z0-9_]{3,30}$")]
    private static partial Regex UsernamePattern();
}
