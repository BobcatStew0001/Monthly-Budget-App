using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface ISavingRepository
{
    Saving CreateSaving(Saving saving, int userId);
    Saving? GetSaving(int id, int userId);
    IEnumerable<Saving> GetAllSavings(int userId);
    Saving? UpdateSaving(Saving saving, int userId);
    void DeleteSaving(int id, int userId);
}