using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class IncomeController:ControllerBase
{
    private readonly IIncomeRepository _incomeRepository;
    public IncomeController(IIncomeRepository incomeRepository)
    {
        _incomeRepository = incomeRepository;
    }
    //All Income
    //Http Get 
    [HttpGet]
    public IActionResult GetAllIncome()
    { 
        var incomes = _incomeRepository.GetAllIncome(User.GetUserId());
        return Ok(incomes); 
    }

    [HttpGet("{id}")]
    public IActionResult GetIncome(int id)
    {
        Income? income = _incomeRepository.GetIncome(id, User.GetUserId());
        return income == null ? NotFound() : Ok(income);
    }
    
    //New Income
    [HttpPost]
    public IActionResult CreateIncome(Income income)
    {
        Income newIncome = _incomeRepository.CreateIncome(income, User.GetUserId());
        return Ok(newIncome);
        
    }
    //Update Income
    
    [HttpPut("{id}")]
    public IActionResult UpdateIncome(int id, Income income)
    {
        income.ID = id;
        Income? updatedIncome = _incomeRepository.UpdateIncome(income, User.GetUserId());
        return updatedIncome == null ? NotFound() : Ok(updatedIncome);
    }
    //Delete Income
    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        _incomeRepository.DeleteIncome(id, User.GetUserId());
        return NoContent();
    }



}