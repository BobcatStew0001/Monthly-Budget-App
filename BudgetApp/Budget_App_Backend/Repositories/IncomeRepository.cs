using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using Dapper;

public class IncomeRepository:IIncomeRepository
{
    private readonly IDbConnection _connection;
    public IncomeRepository(IDbConnection connection)
    {
        _connection = connection;
    }
    public Income CreateIncome(Income income, int userId)
    {
        return _connection.QueryFirstOrDefault<Income>(
            "INSERT INTO incomes (amount, frequency, category_id, source, date, user_id) " +
            "VALUES (@Amount, @Frequency, @CategoryId, @Source, @Date, @UserId) RETURNING *", WithUser(income, userId));    }

    public Income? GetIncome(int id, int userId)
    {
     return _connection.QueryFirstOrDefault<Income>("SELECT * FROM incomes WHERE id=@Id AND user_id=@UserId",new {Id = id, UserId = userId});
    }

    public IEnumerable<Income> GetAllIncome(int userId)
    {
        return _connection.Query<Income>("SELECT * FROM incomes WHERE user_id=@UserId", new {UserId = userId});
    }

    public Income? UpdateIncome(Income income, int userId)
    {
        return _connection.QueryFirstOrDefault<Income>(
            "UPDATE incomes SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, " +
            "source=@Source, date=@Date WHERE id=@ID AND user_id=@UserId RETURNING *", WithUser(income, userId));
    }

    public void DeleteIncome(int id, int userId)
    {
        _connection.Execute("DELETE FROM incomes WHERE id=@Id AND user_id=@UserId", new {Id = id, UserId = userId});
    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Income income, int userId)
    {
        var parameters = new DynamicParameters(income);
        parameters.Add("UserId", userId);
        return parameters;
    }
}