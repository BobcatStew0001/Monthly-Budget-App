using System.Data;
using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface IIncomeRepository
{
    Income CreateIncome(Income income, int userId, IDbTransaction? transaction = null);
    Income? GetIncome(int id, int userId);
    IEnumerable<Income> GetAllIncome(int userId);
    Income? UpdateIncome(Income income, int userId, IDbTransaction? transaction = null);
    void DeleteIncome(int id, int userId, IDbTransaction? transaction = null);
}
