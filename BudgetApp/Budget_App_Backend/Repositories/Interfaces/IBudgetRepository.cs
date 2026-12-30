using BudgetApp.Services;

namespace BudgetApp.Repositories;

public interface IBudgetRepository
{
    // Planned amounts for a month by plan id. kind is "income" or "saving".
    Dictionary<int, decimal> GetTargets(int userId, BudgetMonth month, string kind);
    Dictionary<int, decimal> SavedByGoal(int userId, BudgetMonth month);
    decimal? GetCarryover(int userId, BudgetMonth month);
    void SetCarryover(int userId, BudgetMonth month, decimal amount);
    void ClearCarryover(int userId, BudgetMonth month);
}
