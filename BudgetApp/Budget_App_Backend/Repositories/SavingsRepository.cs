using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using Dapper;

public class SavingRepository : ISavingRepository
{
    private readonly IDbConnection _connection;
    
    public SavingRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public Saving CreateSaving(Saving saving, int userId)
    {
        return _connection.QueryFirstOrDefault<Saving>(
            "INSERT INTO savings (amount, frequency, category_id, goal_name, target_amount, current_amount, deadline, priority, user_id) " +
            "VALUES (@Amount, @Frequency, @CategoryId, @GoalName, @TargetAmount, @CurrentAmount, @Deadline, @Priority, @UserId) RETURNING *", WithUser(saving, userId));
    }

    public Saving? GetSaving(int id, int userId)
    {
        return _connection.QueryFirstOrDefault<Saving>("SELECT * FROM savings WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }

    public IEnumerable<Saving> GetAllSavings(int userId)
    {
        return _connection.Query<Saving>("SELECT * FROM savings WHERE user_id=@UserId", new { UserId = userId });
    }

    public Saving? UpdateSaving(Saving saving, int userId)
    {
        return _connection.QueryFirstOrDefault<Saving>(
            "UPDATE savings SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, " +
            "goal_name=@GoalName, target_amount=@TargetAmount, current_amount=@CurrentAmount, " +
            "deadline=@Deadline, priority=@Priority WHERE id=@Id AND user_id=@UserId RETURNING *", WithUser(saving, userId));
    }

    public void DeleteSaving(int id, int userId)
    {
        _connection.Execute("DELETE FROM savings WHERE id=@Id AND user_id=@UserId", new { Id = id, UserId = userId });
    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Saving saving, int userId)
    {
        var parameters = new DynamicParameters(saving);
        parameters.Add("UserId", userId);
        return parameters;
    }
}