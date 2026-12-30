using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;

namespace BudgetApp.Repositories;

public interface IPaycheckRepository
{
    IEnumerable<Paycheck> GetMonth(int userId, BudgetMonth month);
    Paycheck? Get(int id, int userId);
    Paycheck Create(Paycheck paycheck, int userId);
    Paycheck? Update(Paycheck paycheck, int userId);
    void Delete(int id, int userId);
}
