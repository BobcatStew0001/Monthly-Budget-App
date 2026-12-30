using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Services;

namespace BudgetApp.Repositories;

public interface IBillRepository
{
    IEnumerable<Bill> GetMonth(int userId, BudgetMonth month);
    Bill CreateOneTime(OneTimeExpenseRequest request, bool paid, int userId);
    Bill? UpdateOneTime(int id, OneTimeExpenseRequest request, int userId);
    Bill? SetActual(int id, decimal? actual, int userId);
    Bill? SetPaid(int id, bool paid, int userId);
    bool Remove(int id, int userId);
}
