using System.Data;
using Dapper;
namespace BudgetApp.Repositories;

public class BudgetRepository : IBudgetRepository
{
    private readonly IDbConnection _connection;

    public BudgetRepository(IDbConnection connection)
    {
        _connection = connection;
    }
    public decimal TotalIncome(int userId)
    {
        return _connection.ExecuteScalar<decimal>("SELECT COALESCE(SUM(amount), 0) FROM incomes WHERE user_id=@UserId", new { UserId = userId });
    }

    public decimal TotalExpense(int userId)
    {
        return _connection.ExecuteScalar<decimal>("SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE user_id=@UserId", new { UserId = userId });
    }

    public decimal TotalSavings(int userId)
    {
        return _connection.ExecuteScalar<decimal>("SELECT COALESCE(SUM(amount), 0) FROM savings WHERE user_id=@UserId", new { UserId = userId });

    }

    public decimal Balance(int userId)
    {
        return TotalIncome(userId) - TotalExpense(userId) - TotalSavings(userId);
    }
}