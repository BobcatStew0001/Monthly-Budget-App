using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Repositories;

// The expense PLAN: bills that repeat. What was paid each month is in BillRepository.
public class ExpenseRepository : IExpenseRepository
{
    private readonly IDbConnection _connection;

    public ExpenseRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public Expense CreateExpense(Expense expense, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QuerySingle<Expense>(
            "INSERT INTO expenses (amount, frequency, category_id, description, date, due_day, due_month, start_month, user_id) " +
            "VALUES (@Amount, @Frequency, @CategoryId, @Description, @Date, @DueDay, @DueMonth, @StartMonth, @UserId) RETURNING *",
            WithUser(expense, userId), transaction);
    }

    public Expense? GetExpense(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Expense>(
            "SELECT * FROM expenses WHERE id=@Id AND user_id=@UserId AND archived=0", new { Id = id, UserId = userId });
    }

    public IEnumerable<Expense> GetAllExpenses(int userId)
    {
        return _connection.Query<Expense>(
            "SELECT * FROM expenses WHERE user_id=@UserId AND archived=0 ORDER BY description COLLATE NOCASE",
            new { UserId = userId });
    }

    public Expense? UpdateExpense(Expense expense, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QueryFirstOrDefault<Expense>(
            "UPDATE expenses SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, " +
            "description=@Description, date=@Date, due_day=@DueDay, due_month=@DueMonth " +
            "WHERE id=@ID AND user_id=@UserId AND archived=0 RETURNING *", WithUser(expense, userId), transaction);
    }

    // Archived instead of deleted, because past months still show this bill.
    public void DeleteExpense(int id, int userId, IDbTransaction? transaction = null)
    {
        _connection.Execute("UPDATE expenses SET archived=1 WHERE id=@Id AND user_id=@UserId",
            new { Id = id, UserId = userId }, transaction);
    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Expense expense, int userId)
    {
        var parameters = new DynamicParameters(expense);
        parameters.Add("UserId", userId);
        return parameters;
    }
}
