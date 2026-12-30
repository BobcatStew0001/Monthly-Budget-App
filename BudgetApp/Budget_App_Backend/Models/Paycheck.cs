namespace BudgetApp.Budget_App_Backend.Models;

/// <summary>Money that arrived: a paycheck from an income source, or one-time income.</summary>
public class Paycheck
{
    public int Id { get; set; }
    // The income source it came from, or null for one-time income.
    public int? IncomeId { get; set; }
    public string Source { get; set; } = "";
    // Net pay: what actually reached the bank.
    public decimal Amount { get; set; }
    public string Date { get; set; } = "";

    public bool IsOneTime => IncomeId == null;
}
