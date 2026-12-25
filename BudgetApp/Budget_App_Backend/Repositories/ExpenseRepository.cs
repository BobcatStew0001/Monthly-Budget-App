using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Repositories;

public class ExpenseRepository:IExpenseRepository
{
    
    private readonly IDbConnection _connection;
    
    public ExpenseRepository(IDbConnection connection)
    {
        _connection = connection;
        
    }
    
    public Expense CreateExpense(Expense expense, int userId)
    {
        return _connection.QueryFirstOrDefault<Expense>("INSERT INTO expenses (amount, frequency, category_id, description, date, trend, user_id) VALUES" +
                                                        " (@Amount, @Frequency, @CategoryId, @Description, @Date, @Trend, @UserId) RETURNING *", WithUser(expense, userId));
    }
    public Expense? GetExpense(int id, int userId)
    {
return _connection.QueryFirstOrDefault<Expense>("SELECT * FROM expenses WHERE id=@Id AND user_id=@UserId",new {Id = id, UserId = userId});    }

    public IEnumerable<Expense> GetAllExpenses(int userId)
    {
      return _connection.Query<Expense>("SELECT * FROM expenses WHERE user_id=@UserId", new {UserId = userId});
    }

    public Expense? UpdateExpense(Expense expense, int userId)
    {
        return _connection.QueryFirstOrDefault<Expense>(
            "UPDATE expenses SET amount=@Amount, frequency=@Frequency, category_id=@CategoryId, " +
            "description=@Description, date=@Date, trend=@Trend WHERE id=@ID AND user_id=@UserId RETURNING *", WithUser(expense, userId));
    }

    public void DeleteExpense(int id, int userId)
    {
_connection.Execute("DELETE FROM expenses WHERE id=@Id AND user_id=@UserId", new {Id = id, UserId = userId});    }

    // The entry's own fields plus @UserId, so every query is limited to the logged-in user.
    private static DynamicParameters WithUser(Expense expense, int userId)
    {
        var parameters = new DynamicParameters(expense);
        parameters.Add("UserId", userId);
        return parameters;
    }
    
}