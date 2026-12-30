using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;
using Dapper;

namespace BudgetApp.Repositories;

public class BillRepository : IBillRepository
{
    private readonly IDbConnection _connection;

    public BillRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public IEnumerable<Bill> GetMonth(int userId, BudgetMonth month)
    {
        // Bills with a due date come first, in date order.
        return _connection.Query<Bill>(
            "SELECT * FROM bills WHERE user_id=@UserId AND month=@Month AND skipped=0 " +
            "ORDER BY due_date IS NULL, due_date, name COLLATE NOCASE",
            new { UserId = userId, Month = month.ToString() });
    }

    public Bill CreateOneTime(OneTimeExpenseRequest request, bool paid, int userId)
    {
        return _connection.QuerySingle<Bill>(
            "INSERT INTO bills (user_id, month, name, category_id, due_date, planned, actual, paid) " +
            "VALUES (@UserId, @Month, @Name, @CategoryId, @Date, @Amount, @Actual, @Paid) RETURNING *",
            new
            {
                UserId = userId, Month = request.Date[..7], request.Name, request.CategoryId, request.Date,
                request.Amount, Actual = paid ? request.Amount : (decimal?)null, Paid = paid
            });
    }

    public Bill? UpdateOneTime(int id, OneTimeExpenseRequest request, int userId)
    {
        return _connection.QueryFirstOrDefault<Bill>(
            "UPDATE bills SET month=@Month, name=@Name, category_id=@CategoryId, due_date=@Date, planned=@Amount, " +
            "actual=CASE WHEN paid=1 THEN @Amount END " +
            "WHERE id=@Id AND user_id=@UserId AND expense_id IS NULL RETURNING *",
            new
            {
                Id = id, UserId = userId, Month = request.Date[..7],
                request.Name, request.CategoryId, request.Date, request.Amount
            });
    }

    public Bill? SetActual(int id, decimal? actual, int userId)
    {
        return _connection.QueryFirstOrDefault<Bill>(
            // A paid bill can't have an empty amount, so clearing it goes back to the planned amount.
            "UPDATE bills SET actual=CASE WHEN paid=1 THEN COALESCE(@Actual, planned) ELSE @Actual END " +
            "WHERE id=@Id AND user_id=@UserId AND expense_id IS NOT NULL RETURNING *",
            new { Id = id, Actual = actual, UserId = userId });
    }

    public Bill? SetPaid(int id, bool paid, int userId)
    {
        return _connection.QueryFirstOrDefault<Bill>(
            // Paying fills in the planned amount unless a different one was typed.
            // Undoing takes that filled-in amount back out, but keeps a typed one.
            "UPDATE bills SET paid=@Paid, actual=CASE WHEN @Paid THEN COALESCE(actual, planned) " +
            "WHEN actual=planned THEN NULL ELSE actual END " +
            "WHERE id=@Id AND user_id=@UserId RETURNING *",
            new { Id = id, Paid = paid, UserId = userId });
    }

    public bool Remove(int id, int userId)
    {
        // A one-time expense is deleted. A recurring bill is hidden for this month only:
        // deleting its row would make the plan add it right back.
        int removed = _connection.Execute(
            "DELETE FROM bills WHERE id=@Id AND user_id=@UserId AND expense_id IS NULL",
            new { Id = id, UserId = userId });

        return removed > 0 || _connection.Execute(
            "UPDATE bills SET skipped=1 WHERE id=@Id AND user_id=@UserId",
            new { Id = id, UserId = userId }) > 0;
    }
}
