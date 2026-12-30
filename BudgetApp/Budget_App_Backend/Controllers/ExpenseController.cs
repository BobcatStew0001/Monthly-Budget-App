using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

// The monthly plan for recurring bills. Every change also updates the current and later months.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ExpenseController : ControllerBase
{
    private readonly IExpenseRepository _expenseRepository;
    private readonly MonthService _months;

    public ExpenseController(IExpenseRepository expenseRepository, MonthService months)
    {
        _expenseRepository = expenseRepository;
        _months = months;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_expenseRepository.GetAllExpenses(User.GetUserId()));
    }

    [HttpGet("{id}")]
    public IActionResult Get(int id)
    {
        Expense? expense = _expenseRepository.GetExpense(id, User.GetUserId());
        return expense == null ? NotFound() : Ok(expense);
    }

    [HttpPost]
    public IActionResult Create(Expense expense)
    {
        if (Check.Expense(expense) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        expense.StartMonth = BudgetMonth.Current.ToString();
        return Ok(_months.ChangePlan(userId, transaction => _expenseRepository.CreateExpense(expense, userId, transaction)));
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, Expense expense)
    {
        if (Check.Expense(expense) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        expense.ID = id;
        Expense? updated = _months.ChangePlan(userId, transaction => _expenseRepository.UpdateExpense(expense, userId, transaction));
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        int userId = User.GetUserId();
        _months.ChangePlan(userId, transaction =>
        {
            _expenseRepository.DeleteExpense(id, userId, transaction);
            return true;
        });
        return NoContent();
    }
}
