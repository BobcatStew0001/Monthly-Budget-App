using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;


namespace BudgetApp.Controllers;
[ApiController]
[Authorize]
[Route("api/[controller]")]

public class ExpenseController:ControllerBase
{
    private readonly IExpenseRepository _expenseRepository;
    
    public ExpenseController(IExpenseRepository expenseRepository)
    {
        _expenseRepository = expenseRepository;
    }
    //HttpGet
    [HttpGet]
    public IActionResult GetAllExpenses()
    { 
       var GetAllExpense = _expenseRepository.GetAllExpenses(User.GetUserId());
        return Ok(GetAllExpense); 
    }

    [HttpGet("{id}")]
    public IActionResult GetExpense(int id)
    {
        Expense? expense = _expenseRepository.GetExpense(id, User.GetUserId());
        return expense == null ? NotFound() : Ok(expense);
    }
    
    //HttpPost & HttpPut
    [HttpPost]
    public IActionResult CreateExpense(Expense expense)
    {
        Expense newExpense = _expenseRepository.CreateExpense(expense, User.GetUserId());
        return Ok(newExpense);
        
    }
    
    [HttpPut("{id}")]
    public IActionResult UpdateExpense(int id, Expense expense)
    {
        expense.ID = id;
        Expense? updatedExpense = _expenseRepository.UpdateExpense(expense, User.GetUserId());
        return updatedExpense == null ? NotFound() : Ok(updatedExpense);
    }
    //HttpDelete
    [HttpDelete("{id}")]
    public IActionResult DeleteExpense(int id)
    {
        _expenseRepository.DeleteExpense(id, User.GetUserId());
        return NoContent();
    }
    
    
    
}