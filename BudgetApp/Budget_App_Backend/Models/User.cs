namespace BudgetApp.Budget_App_Backend.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";

    // Salted PBKDF2 hash from PasswordHasher. Never send this to the frontend.
    public string PasswordHash { get; set; } = "";
    public string CreatedAt { get; set; } = "";

    // Hash of the one-time recovery code, or null if the user has not made one.
    public string? RecoveryHash { get; set; }
}

// What the login and new-user forms send.
public class AuthRequest
{
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
}

public class ChangePasswordRequest
{
    public string CurrentPassword { get; set; } = "";
    public string NewPassword { get; set; } = "";
}

public class ResetPasswordRequest
{
    public string Username { get; set; } = "";
    public string RecoveryCode { get; set; } = "";
    public string NewPassword { get; set; } = "";
}

public class PasswordRequest
{
    public string Password { get; set; } = "";
}
