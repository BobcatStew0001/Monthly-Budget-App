using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

// The monthly plan for savings goals. Every change also updates the current and later months.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class SavingController : ControllerBase
{
    private readonly ISavingRepository _savingRepository;
    private readonly IDepositRepository _deposits;
    private readonly MonthService _months;

    public SavingController(ISavingRepository savingRepository, IDepositRepository deposits, MonthService months)
    {
        _savingRepository = savingRepository;
        _deposits = deposits;
        _months = months;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        int userId = User.GetUserId();
        Dictionary<int, decimal> deposited = _deposits.TotalsByGoal(userId);

        return Ok(_savingRepository.GetAllSavings(userId).Select(goal => new
        {
            goal.ID, goal.GoalName, goal.Amount, goal.Frequency, goal.CategoryId, goal.TargetAmount,
            goal.CurrentAmount, goal.Deadline, goal.Priority,
            // The balance is worked out from the deposits, so it can never get out of step with them.
            Balance = goal.CurrentAmount + deposited.GetValueOrDefault(goal.ID)
        }));
    }

    [HttpGet("{id}")]
    public IActionResult Get(int id)
    {
        Saving? saving = _savingRepository.GetSaving(id, User.GetUserId());
        return saving == null ? NotFound() : Ok(saving);
    }

    [HttpPost]
    public IActionResult Create(Saving saving)
    {
        if (Check.Saving(saving) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        saving.StartMonth = BudgetMonth.Current.ToString();
        return Ok(_months.ChangePlan(userId, transaction => _savingRepository.CreateSaving(saving, userId, transaction)));
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, Saving saving)
    {
        if (Check.Saving(saving) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        saving.ID = id;
        Saving? updated = _months.ChangePlan(userId, transaction => _savingRepository.UpdateSaving(saving, userId, transaction));
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        int userId = User.GetUserId();
        _months.ChangePlan(userId, transaction =>
        {
            _savingRepository.DeleteSaving(id, userId, transaction);
            return true;
        });
        return NoContent();
    }
}
