using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Repositories;

public class UserRepository : IUserRepository
{
    private readonly IDbConnection _connection;

    public UserRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public User? GetByUsername(string username)
    {
        return _connection.QueryFirstOrDefault<User>(
            "SELECT * FROM users WHERE username = @Username", new { Username = username });
    }

    public User CreateUser(string username, string passwordHash)
    {
        _connection.Open();
        using var transaction = _connection.BeginTransaction();

        User user = _connection.QuerySingle<User>(
            "INSERT INTO users (username, password_hash, created_at) " +
            "VALUES (@Username, @PasswordHash, @CreatedAt) RETURNING *",
            new { Username = username, PasswordHash = passwordHash, CreatedAt = DateTime.UtcNow.ToString("o") },
            transaction);

        // Entries saved before logins existed have no owner.
        // The first account created on this computer takes them over.
        int userCount = _connection.ExecuteScalar<int>("SELECT COUNT(*) FROM users", transaction: transaction);
        if (userCount == 1)
        {
            foreach (string table in new[] { "incomes", "expenses", "savings" })
            {
                _connection.Execute($"UPDATE {table} SET user_id = @Id WHERE user_id IS NULL",
                    new { user.Id }, transaction);
            }
        }

        transaction.Commit();
        return user;
    }
}
