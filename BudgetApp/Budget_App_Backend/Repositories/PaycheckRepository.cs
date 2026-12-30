using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;
using Dapper;

namespace BudgetApp.Repositories;

public class PaycheckRepository : IPaycheckRepository
{
    private readonly IDbConnection _connection;

    public PaycheckRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public IEnumerable<Paycheck> GetMonth(int userId, BudgetMonth month)
    {
        return _connection.Query<Paycheck>(
            "SELECT * FROM paychecks WHERE user_id=@UserId AND date BETWEEN @First AND @Last ORDER BY date DESC, id DESC",
            new
            {
                UserId = userId,
                First = Schedule.FormatDate(month.FirstDay),
                Last = Schedule.FormatDate(month.LastDay)
            });
    }

    public Paycheck? Get(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Paycheck>(
            "SELECT * FROM paychecks WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }

    public Paycheck Create(Paycheck paycheck, int userId)
    {
        return _connection.QuerySingle<Paycheck>(
            "INSERT INTO paychecks (user_id, income_id, source, amount, date) " +
            "VALUES (@UserId, @IncomeId, @Source, @Amount, @Date) RETURNING *",
            new { UserId = userId, paycheck.IncomeId, paycheck.Source, paycheck.Amount, paycheck.Date });
    }

    public Paycheck? Update(Paycheck paycheck, int userId)
    {
        return _connection.QueryFirstOrDefault<Paycheck>(
            "UPDATE paychecks SET income_id=@IncomeId, source=@Source, amount=@Amount, date=@Date " +
            "WHERE id=@Id AND user_id=@UserId RETURNING *",
            new { paycheck.Id, UserId = userId, paycheck.IncomeId, paycheck.Source, paycheck.Amount, paycheck.Date });
    }

    public void Delete(int id, int userId)
    {
        _connection.Execute("DELETE FROM paychecks WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }
}
