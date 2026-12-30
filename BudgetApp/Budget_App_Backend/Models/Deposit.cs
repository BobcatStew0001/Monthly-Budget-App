namespace BudgetApp.Budget_App_Backend.Models;

/// <summary>Money put into a savings goal. A withdrawal is a negative amount.</summary>
public class Deposit
{
    public int Id { get; set; }
    public int SavingId { get; set; }
    public decimal Amount { get; set; }
    public string Date { get; set; } = "";
    // Filled in from the goal when reading.
    public string? GoalName { get; set; }
}
