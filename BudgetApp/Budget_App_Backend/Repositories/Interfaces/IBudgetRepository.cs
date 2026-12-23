namespace BudgetApp.Repositories;

public interface IBudgetRepository
{
    decimal TotalIncome(int userId);
    decimal TotalExpense(int userId);
    decimal TotalSavings(int userId);
    decimal Balance(int userId);
    
}