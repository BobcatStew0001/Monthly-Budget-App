using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Repositories;

// The income PLAN: where money comes from. Actual paychecks are in PaycheckRepository.
public class IncomeRepository : IIncomeRepository
{
    private readonly IDbConnection _connection;

    public IncomeRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public Income CreateIncome(Income income, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QuerySingle<Income>(
            "INSERT INTO incomes (amount, frequency, category_id, source, date, " +
            "start_month, user_id) VALUES (@Amount, @Frequency, @CategoryId, @Source, @Date, @StartMonth, @UserId) RETURNING *",
            WithUser(income, userId), transaction);
    }

    public Income? GetIncome(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Income>(
            "SELECT * FROM incomes WHERE id=@Id AND user_id=@UserId AND archived=0", new { Id = id, UserId = userId });
    }

    public IEnumerable<Income> GetAllIncome(int userId)
    {
        return _connection.Query<Income>(
            "SELECT * FROM incomes WHERE user_id=@UserId AND archived=0 ORDER BY source COLLATE NOCASE",
            new { UserId = userId });
    }

    public Income? UpdateIncome(Income income, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QueryFirstOrDefault<Income>(
            "UPDATE incomes SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, " +
            "source=@Source, date=@Date " +
            "WHERE id=@ID AND user_id=@UserId AND archived=0 RETURNING *", WithUser(income, userId), transaction);
    }

    // Archived instead of deleted, because past paychecks still point to this entry.
    public void DeleteIncome(int id, int userId, IDbTransaction? transaction = null)
    {
        _connection.Execute("UPDATE incomes SET archived=1 WHERE id=@Id AND user_id=@UserId",
            new { Id = id, UserId = userId }, transaction);
    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Income income, int userId)
    {
        var parameters = new DynamicParameters(income);
        parameters.Add("UserId", userId);
        return parameters;
    }
}
