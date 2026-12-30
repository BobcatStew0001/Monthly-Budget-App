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

    public User? GetById(int id)
    {
        return _connection.QueryFirstOrDefault<User>("SELECT * FROM users WHERE id = @Id", new { Id = id });
    }

    public void SetPassword(int id, string passwordHash)
    {
        _connection.Execute("UPDATE users SET password_hash = @PasswordHash WHERE id = @Id",
            new { Id = id, PasswordHash = passwordHash });
    }

    public void SetRecoveryHash(int id, string recoveryHash)
    {
        _connection.Execute("UPDATE users SET recovery_hash = @RecoveryHash WHERE id = @Id",
            new { Id = id, RecoveryHash = recoveryHash });
    }

    public bool ResetPassword(int id, string passwordHash, string oldRecoveryHash, string newRecoveryHash)
    {
        return _connection.Execute(
            "UPDATE users SET password_hash = @PasswordHash, recovery_hash = @NewRecoveryHash " +
            "WHERE id = @Id AND recovery_hash = @OldRecoveryHash",
            new
            {
                Id = id, PasswordHash = passwordHash,
                OldRecoveryHash = oldRecoveryHash, NewRecoveryHash = newRecoveryHash
            }) == 1;
    }

    public User CreateUser(string username, string passwordHash, string recoveryHash)
    {
        _connection.Open();
        using var transaction = _connection.BeginTransaction();

        User user = _connection.QuerySingle<User>(
            "INSERT INTO users (username, password_hash, recovery_hash, created_at) " +
            "VALUES (@Username, @PasswordHash, @RecoveryHash, @CreatedAt) RETURNING *",
            new
            {
                Username = username, PasswordHash = passwordHash, RecoveryHash = recoveryHash,
                CreatedAt = DateTime.UtcNow.ToString("o")
            },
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
