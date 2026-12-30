using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;
using Dapper;

namespace BudgetApp.Repositories;

public class DepositRepository : IDepositRepository
{
    private readonly IDbConnection _connection;

    public DepositRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public IEnumerable<Deposit> GetMonth(int userId, BudgetMonth month)
    {
        return _connection.Query<Deposit>(
            "SELECT d.*, s.goal_name FROM deposits d JOIN savings s ON s.id = d.saving_id " +
            "WHERE d.user_id=@UserId AND d.date BETWEEN @First AND @Last ORDER BY d.date DESC, d.id DESC",
            new
            {
                UserId = userId,
                First = Schedule.FormatDate(month.FirstDay),
                Last = Schedule.FormatDate(month.LastDay)
            });
    }

    public Deposit? Get(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Deposit>(
            "SELECT * FROM deposits WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }

    public Dictionary<int, decimal> TotalsByGoal(int userId)
    {
        return _connection.Query<(int SavingId, decimal Total)>(
                "SELECT saving_id, SUM(amount) FROM deposits WHERE user_id=@UserId GROUP BY saving_id",
                new { UserId = userId })
            .ToDictionary(row => row.SavingId, row => Math.Round(row.Total, 2));
    }

    public Deposit Create(Deposit deposit, int userId)
    {
        return _connection.QuerySingle<Deposit>(
            "INSERT INTO deposits (user_id, saving_id, amount, date) " +
            "VALUES (@UserId, @SavingId, @Amount, @Date) RETURNING *",
            new { UserId = userId, deposit.SavingId, deposit.Amount, deposit.Date });
    }

    public Deposit? Update(Deposit deposit, int userId)
    {
        return _connection.QueryFirstOrDefault<Deposit>(
            "UPDATE deposits SET saving_id=@SavingId, amount=@Amount, date=@Date " +
            "WHERE id=@Id AND user_id=@UserId RETURNING *",
            new { deposit.Id, UserId = userId, deposit.SavingId, deposit.Amount, deposit.Date });
    }

    public void Delete(int id, int userId)
    {
        _connection.Execute("DELETE FROM deposits WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }
}
