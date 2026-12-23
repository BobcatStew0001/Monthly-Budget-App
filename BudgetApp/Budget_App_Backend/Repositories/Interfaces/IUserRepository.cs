using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface IUserRepository
{
    User? GetByUsername(string username);
    User CreateUser(string username, string passwordHash);
}
