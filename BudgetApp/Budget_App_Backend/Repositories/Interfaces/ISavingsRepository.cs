using System.Data;
using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface ISavingRepository
{
    Saving CreateSaving(Saving saving, int userId, IDbTransaction? transaction = null);
    Saving? GetSaving(int id, int userId);
    IEnumerable<Saving> GetAllSavings(int userId);
    Saving? UpdateSaving(Saving saving, int userId, IDbTransaction? transaction = null);
    void DeleteSaving(int id, int userId, IDbTransaction? transaction = null);
}
