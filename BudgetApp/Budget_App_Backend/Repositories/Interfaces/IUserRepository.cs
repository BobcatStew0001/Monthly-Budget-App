using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Repositories;

public interface IUserRepository
{
    User? GetByUsername(string username);
    User? GetById(int id);
    User CreateUser(string username, string passwordHash, string recoveryHash);
    void SetPassword(int id, string passwordHash);
    void SetRecoveryHash(int id, string recoveryHash);
    // Changes both together, and only if the old recovery code is still the current one.
    bool ResetPassword(int id, string passwordHash, string oldRecoveryHash, string newRecoveryHash);
}
