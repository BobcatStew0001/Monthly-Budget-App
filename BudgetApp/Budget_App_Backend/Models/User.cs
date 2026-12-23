namespace BudgetApp.Budget_App_Backend.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";

    // Salted PBKDF2 hash from PasswordHasher. Never send this to the frontend.
    public string PasswordHash { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}

// What the login and new-user forms send.
public class AuthRequest
{
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
}
