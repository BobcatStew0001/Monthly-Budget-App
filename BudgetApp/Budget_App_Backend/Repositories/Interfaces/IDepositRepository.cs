using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;

namespace BudgetApp.Repositories;

public interface IDepositRepository
{
    IEnumerable<Deposit> GetMonth(int userId, BudgetMonth month);
    Deposit? Get(int id, int userId);
    // Everything ever put into each goal, by goal id. Does not include the starting amount.
    Dictionary<int, decimal> TotalsByGoal(int userId);
    Deposit Create(Deposit deposit, int userId);
    Deposit? Update(Deposit deposit, int userId);
    void Delete(int id, int userId);
}
