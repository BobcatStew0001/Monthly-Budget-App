using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Repositories;

// The savings PLAN: goals and how much to put in each month. Actual deposits are in DepositRepository.
public class SavingRepository : ISavingRepository
{
    private readonly IDbConnection _connection;

    public SavingRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public Saving CreateSaving(Saving saving, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QuerySingle<Saving>(
            "INSERT INTO savings (amount, frequency, category_id, goal_name, " +
            "target_amount, current_amount, deadline, priority, " +
            "start_month, user_id) VALUES (@Amount, @Frequency, @CategoryId, @GoalName, " +
            "@TargetAmount, @CurrentAmount, @Deadline, @Priority, @StartMonth, @UserId) RETURNING *",
            WithUser(saving, userId), transaction);
    }

    public Saving? GetSaving(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Saving>(
            "SELECT * FROM savings WHERE id=@Id AND user_id=@UserId AND archived=0", new { Id = id, UserId = userId });
    }

    public IEnumerable<Saving> GetAllSavings(int userId)
    {
        return _connection.Query<Saving>(
            "SELECT * FROM savings WHERE user_id=@UserId AND archived=0 ORDER BY goal_name COLLATE NOCASE",
            new { UserId = userId });
    }

    public Saving? UpdateSaving(Saving saving, int userId, IDbTransaction? transaction = null)
    {
        return _connection.QueryFirstOrDefault<Saving>(
            "UPDATE savings SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, goal_name=@GoalName, " +
            "target_amount=@TargetAmount, current_amount=@CurrentAmount, deadline=@Deadline, priority=@Priority " +
            "WHERE id=@ID AND user_id=@UserId AND archived=0 RETURNING *", WithUser(saving, userId), transaction);
    }

    // Archived instead of deleted, because past deposits still point to this entry.
    public void DeleteSaving(int id, int userId, IDbTransaction? transaction = null)
    {
        _connection.Execute("UPDATE savings SET archived=1 WHERE id=@Id AND user_id=@UserId",
            new { Id = id, UserId = userId }, transaction);
    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Saving saving, int userId)
    {
        var parameters = new DynamicParameters(saving);
        parameters.Add("UserId", userId);
        return parameters;
    }
}
