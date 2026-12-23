using System.Security.Claims;
using System.Text.RegularExpressions;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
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
        string hash = _passwordHasher.HashPassword(new User { Username = username }, request.Password);
        User user = _userRepository.CreateUser(username, hash);

        await SignIn(user);
        return Ok(new { username = user.Username });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(AuthRequest request)
    {
        User? user = _userRepository.GetByUsername(request.Username.Trim());

        // Same message whether the username or the password is wrong,
        // so the form doesn't reveal which usernames exist.
        if (user == null ||
            _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new { message = "Wrong username or password." });
        }

        await SignIn(user);
        return Ok(new { username = user.Username });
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
        return Ok(new { username = User.Identity!.Name });
    }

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
