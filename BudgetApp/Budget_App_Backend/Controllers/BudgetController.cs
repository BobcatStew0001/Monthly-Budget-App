using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

public class CarryoverRequest
{
    // true = start this month with last month's leftover. false = start from zero.
    public bool Accept { get; set; }
}

// Totals and charts that combine income, expenses and savings.
[ApiController]
[Authorize]
[Route("api/[controller]/{month}")]
public class BudgetController : ControllerBase
{
    private readonly BudgetSummaryService _summaries;
    private readonly IBudgetRepository _budget;

    public BudgetController(BudgetSummaryService summaries, IBudgetRepository budget)
    {
        _summaries = summaries;
        _budget = budget;
    }

    [HttpGet]
    public IActionResult GetSummary(BudgetMonth month)
    {
        return Ok(_summaries.GetSummary(User.GetUserId(), month));
    }

    [HttpGet("history")]
    public IActionResult GetHistory(BudgetMonth month, int count = 6)
    {
        return Ok(_summaries.GetHistory(User.GetUserId(), month, Math.Clamp(count, 1, 24)));
    }

    [HttpGet("paychecks")]
    public IActionResult GetPaycheckPlan(BudgetMonth month)
    {
        return Ok(_summaries.GetPaycheckPlan(User.GetUserId(), month));
    }

    [HttpPut("carryover")]
    public IActionResult SetCarryover(BudgetMonth month, CarryoverRequest request)
    {
        int userId = User.GetUserId();
        MonthSummary summary = _summaries.GetSummary(userId, month);
        if (summary.PreviousLeftover is not { } leftover)
            return BadRequest(new { message = "There is nothing to bring over from last month." });

        _budget.SetCarryover(userId, month, request.Accept ? leftover : 0);
        return Ok(_summaries.GetSummary(userId, month));
    }

    // Takes the answer back, so the app asks again.
    [HttpDelete("carryover")]
    public IActionResult ClearCarryover(BudgetMonth month)
    {
        _budget.ClearCarryover(User.GetUserId(), month);
        return NoContent();
    }
}
