using System.Security.Claims;

namespace BudgetApp.Controllers;

public static class ClaimsPrincipalExtensions
{
    // The logged-in user's id, read from the auth cookie set in AuthController.SignIn.
    // Only call this from [Authorize] controllers, where a user is guaranteed.
    public static int GetUserId(this ClaimsPrincipal user)
    {
        return int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }
}
