using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace BudgetApp.Controllers;

// Money really put into savings goals, or taken out of them.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class DepositController : ControllerBase
{
    private readonly IDepositRepository _deposits;
    private readonly ISavingRepository _savings;
    private readonly IBudgetRepository _budget;
    private readonly MonthService _months;

    public DepositController(IDepositRepository deposits, ISavingRepository savings,
        IBudgetRepository budget, MonthService months)
    {
        _deposits = deposits;
        _savings = savings;
        _budget = budget;
        _months = months;
    }

    [HttpGet]
    public IActionResult GetMonth([BindRequired] BudgetMonth month)
    {
        int userId = User.GetUserId();
        _months.Prepare(userId, month);
        return Ok(new
        {
            Deposits = _deposits.GetMonth(userId, month),
            // This month's own copy of the plan, by goal id.
            Planned = _budget.GetTargets(userId, month, "saving")
        });
    }

    [HttpPost]
    public IActionResult Create(Deposit deposit)
    {
        deposit.Id = 0;
        if (FindProblem(deposit) is { } problem) return BadRequest(new { message = problem });
        return Ok(_deposits.Create(deposit, User.GetUserId()));
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, Deposit deposit)
    {
        deposit.Id = id;
        if (_deposits.Get(id, User.GetUserId()) == null) return NotFound();
        if (FindProblem(deposit) is { } problem) return BadRequest(new { message = problem });
        return Ok(_deposits.Update(deposit, User.GetUserId()));
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        _deposits.Delete(id, User.GetUserId());
        return NoContent();
    }

    private string? FindProblem(Deposit deposit)
    {
        if (Check.Deposit(deposit) is { } problem) return problem;

        int userId = User.GetUserId();
        Saving? goal = _savings.GetSaving(deposit.SavingId, userId);
        if (goal == null) return "Pick a savings goal.";

        if (deposit.Amount < 0)
        {
            // When editing, leave out the old version of this same withdrawal.
            Deposit? old = _deposits.Get(deposit.Id, userId);
            decimal balance = goal.CurrentAmount + _deposits.TotalsByGoal(userId).GetValueOrDefault(goal.ID)
                              - (old?.SavingId == goal.ID ? old.Amount : 0);
            if (balance + deposit.Amount < 0) return $"{goal.GoalName} only has ${balance:N2} in it.";
        }
        return null;
    }
}
