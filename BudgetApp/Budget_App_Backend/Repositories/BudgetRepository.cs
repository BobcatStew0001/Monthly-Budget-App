using System.Data;
using BudgetApp.Services;
using Dapper;

namespace BudgetApp.Repositories;

public class BudgetRepository : IBudgetRepository
{
    private readonly IDbConnection _connection;

    public BudgetRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public Dictionary<int, decimal> GetTargets(int userId, BudgetMonth month, string kind)
    {
        return _connection.Query<(int SourceId, decimal Planned)>(
                "SELECT source_id, planned FROM month_targets WHERE user_id=@UserId AND month=@Month AND kind=@Kind",
                new { UserId = userId, Month = month.ToString(), Kind = kind })
            .ToDictionary(row => row.SourceId, row => row.Planned);
    }

    public Dictionary<int, decimal> SavedByGoal(int userId, BudgetMonth month)
    {
        return _connection.Query<(int SavingId, decimal Total)>(
                "SELECT saving_id, SUM(amount) FROM deposits " +
                "WHERE user_id=@UserId AND date BETWEEN @First AND @Last GROUP BY saving_id",
                new
                {
                    UserId = userId,
                    First = Schedule.FormatDate(month.FirstDay),
                    Last = Schedule.FormatDate(month.LastDay)
                })
            .ToDictionary(row => row.SavingId, row => Math.Round(row.Total, 2));
    }

    public decimal? GetCarryover(int userId, BudgetMonth month)
    {
        return _connection.QueryFirstOrDefault<decimal?>(
            "SELECT amount FROM carryovers WHERE user_id=@UserId AND month=@Month",
            new { UserId = userId, Month = month.ToString() });
    }

    public void SetCarryover(int userId, BudgetMonth month, decimal amount)
    {
        _connection.Execute(
            "INSERT INTO carryovers (user_id, month, amount) VALUES (@UserId, @Month, @Amount) " +
            "ON CONFLICT (user_id, month) DO UPDATE SET amount=excluded.amount",
            new { UserId = userId, Month = month.ToString(), Amount = amount });
    }

    public void ClearCarryover(int userId, BudgetMonth month)
    {
        _connection.Execute("DELETE FROM carryovers WHERE user_id=@UserId AND month=@Month",
            new { UserId = userId, Month = month.ToString() });
    }
}
