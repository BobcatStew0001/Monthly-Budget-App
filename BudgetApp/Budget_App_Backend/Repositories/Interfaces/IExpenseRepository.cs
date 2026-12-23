using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface IExpenseRepository
{
    Expense CreateExpense(Expense expense, int userId);//Create
    Expense? GetExpense(int id, int userId);//Read
    IEnumerable<Expense> GetAllExpenses(int userId);//Read
    Expense? UpdateExpense(Expense expense, int userId);//Update
    void DeleteExpense(int id, int userId);//Delete
}