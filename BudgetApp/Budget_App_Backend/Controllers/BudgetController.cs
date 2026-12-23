using BudgetApp.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;
[ApiController]
[Authorize]
[Route("api/[controller]")]

public class BudgetController : ControllerBase
{
    
    private readonly IBudgetRepository _budgetRepository;
   
    

    public BudgetController(IBudgetRepository budgetRepository)
    {
       
        _budgetRepository = budgetRepository;
    }
    [HttpGet]
    public IActionResult GetBudgetSummary()
    {
        int userId = User.GetUserId();
        var totalIncome = _budgetRepository.TotalIncome(userId);
        var totalExpense = _budgetRepository.TotalExpense(userId);
        var totalSavings = _budgetRepository.TotalSavings(userId);
        var balance = _budgetRepository.Balance(userId);
        return Ok(new {totalIncome, totalExpense, totalSavings, balance});
    }

   
}