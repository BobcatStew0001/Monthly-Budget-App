using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace BudgetApp.Controllers;

// Money that really arrived: paychecks and one-time income.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class PaycheckController : ControllerBase
{
    private readonly IPaycheckRepository _paychecks;
    private readonly IIncomeRepository _incomes;

    public PaycheckController(IPaycheckRepository paychecks, IIncomeRepository incomes)
    {
        _paychecks = paychecks;
        _incomes = incomes;
    }

    [HttpGet]
    public IActionResult GetMonth([BindRequired] BudgetMonth month)
    {
        return Ok(_paychecks.GetMonth(User.GetUserId(), month));
    }

    [HttpPost]
    public IActionResult Create(Paycheck paycheck)
    {
        paycheck.Id = 0;
        if (FindProblem(paycheck) is { } problem) return BadRequest(new { message = problem });
        return Ok(_paychecks.Create(paycheck, User.GetUserId()));
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, Paycheck paycheck)
    {
        paycheck.Id = id;
        if (FindProblem(paycheck) is { } problem) return BadRequest(new { message = problem });

        Paycheck? updated = _paychecks.Update(paycheck, User.GetUserId());
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        _paychecks.Delete(id, User.GetUserId());
        return NoContent();
    }

    private string? FindProblem(Paycheck paycheck)
    {
        if (paycheck.IncomeId is { } incomeId)
        {
            // Also stops a paycheck from being linked to another user's income source.
            Income? source = _incomes.GetIncome(incomeId, User.GetUserId());
            if (source != null) paycheck.Source = source.Source ?? $"Income #{source.ID}";
            else if (!IsUnchangedSource(paycheck)) return "Pick an income source.";
        }
        paycheck.Source = paycheck.Source.Trim();
        return Check.Paycheck(paycheck);
    }

    // A paycheck from a job that was since removed from the plan can still be corrected.
    private bool IsUnchangedSource(Paycheck paycheck) =>
        _paychecks.Get(paycheck.Id, User.GetUserId())?.IncomeId == paycheck.IncomeId;
}
