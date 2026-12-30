namespace BudgetApp.Budget_App_Backend.Models;

public class Expense:BudgetEntry
{
    public ExpenseCategory Category { get; set; }
    public string? Description { get; set; }
    // The first due date. Only weekly and biweekly bills use it.
    public string? Date { get; set; }
    public string? Trend { get; set; }
    // Day of the month (1-31), and the month (1-12) for yearly bills. Empty until the user fills it in.
    public int? DueDay { get; set; }
    public int? DueMonth { get; set; }
    
    public Expense()
    {
        
    }
    
    public Expense(decimal amount, string frequency, ExpenseCategory category,
        string description, string date, string trend) : base(amount, frequency)
    {
       Category = category;
       Description = description;
       Date = date;
       Trend = trend;
    }
}