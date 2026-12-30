using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace BudgetApp.Controllers;

// What was really spent in a month: recurring bills and one-time expenses.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class BillController : ControllerBase
{
    private readonly IBillRepository _bills;
    private readonly MonthService _months;

    public BillController(IBillRepository bills, MonthService months)
    {
        _bills = bills;
        _months = months;
    }

    [HttpGet]
    public IActionResult GetMonth([BindRequired] BudgetMonth month)
    {
        int userId = User.GetUserId();
        _months.Prepare(userId, month);
        return Ok(_bills.GetMonth(userId, month));
    }

    [HttpPost]
    public IActionResult CreateOneTime(OneTimeExpenseRequest request)
    {
        if (Check.OneTimeExpense(request) is { } problem) return BadRequest(new { message = problem });
        request.Name = request.Name.Trim();

        // Dated today or earlier means it already happened. A later date is something still to pay.
        bool paid = Schedule.ParseDate(request.Date) <= DateOnly.FromDateTime(DateTime.Today);
        return Ok(_bills.CreateOneTime(request, paid, User.GetUserId()));
    }

    [HttpPut("{id}")]
    public IActionResult UpdateOneTime(int id, OneTimeExpenseRequest request)
    {
        if (Check.OneTimeExpense(request) is { } problem) return BadRequest(new { message = problem });
        request.Name = request.Name.Trim();

        Bill? bill = _bills.UpdateOneTime(id, request, User.GetUserId());
        return bill == null ? NotFound() : Ok(bill);
    }

    [HttpPut("{id}/actual")]
    public IActionResult SetActual(int id, BillAmountRequest request)
    {
        if (request.Actual is { } actual && Check.Amount(actual) is { } problem)
            return BadRequest(new { message = problem });

        Bill? bill = _bills.SetActual(id, request.Actual, User.GetUserId());
        return bill == null ? NotFound() : Ok(bill);
    }

    [HttpPut("{id}/paid")]
    public IActionResult SetPaid(int id, BillPaidRequest request)
    {
        Bill? bill = _bills.SetPaid(id, request.Paid, User.GetUserId());
        return bill == null ? NotFound() : Ok(bill);
    }

    [HttpDelete("{id}")]
    public IActionResult Remove(int id)
    {
        return _bills.Remove(id, User.GetUserId()) ? NoContent() : NotFound();
    }
}
