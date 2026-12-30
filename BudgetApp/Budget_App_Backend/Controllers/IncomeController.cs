using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

// The monthly plan for income sources. Every change also updates the current and later months.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class IncomeController : ControllerBase
{
    private readonly IIncomeRepository _incomeRepository;
    private readonly MonthService _months;

    public IncomeController(IIncomeRepository incomeRepository, MonthService months)
    {
        _incomeRepository = incomeRepository;
        _months = months;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_incomeRepository.GetAllIncome(User.GetUserId()));
    }

    [HttpGet("{id}")]
    public IActionResult Get(int id)
    {
        Income? income = _incomeRepository.GetIncome(id, User.GetUserId());
        return income == null ? NotFound() : Ok(income);
    }

    [HttpPost]
    public IActionResult Create(Income income)
    {
        if (Check.Income(income) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        income.StartMonth = BudgetMonth.Current.ToString();
        return Ok(_months.ChangePlan(userId, transaction => _incomeRepository.CreateIncome(income, userId, transaction)));
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, Income income)
    {
        if (Check.Income(income) is { } problem) return BadRequest(new { message = problem });

        int userId = User.GetUserId();
        income.ID = id;
        Income? updated = _months.ChangePlan(userId, transaction => _incomeRepository.UpdateIncome(income, userId, transaction));
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        int userId = User.GetUserId();
        _months.ChangePlan(userId, transaction =>
        {
            _incomeRepository.DeleteIncome(id, userId, transaction);
            return true;
        });
        return NoContent();
    }
}
