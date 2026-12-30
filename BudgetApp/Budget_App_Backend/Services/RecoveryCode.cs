using System.Security.Cryptography;

namespace BudgetApp.Services;

/// <summary>One-time codes for getting back in after a forgotten password.</summary>
public static class RecoveryCode
{
    // No 0/O or 1/I/L, which are easy to mix up when read off paper.
    private const string Letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    // 16 random letters from a secure generator: far too many combinations to guess.
    public static string Create()
    {
        string code = RandomNumberGenerator.GetString(Letters, 16);
        return string.Join('-', code.Chunk(4).Select(group => new string(group)));
    }

    // Accepts the code however it's typed: lower case, with spaces, or without dashes.
    public static string Clean(string typed) =>
        new(typed.ToUpperInvariant().Where(char.IsAsciiLetterOrDigit).ToArray());
}
