namespace BudgetApp.Budget_App_Backend.Models;

public class Income: BudgetEntry
{
    public IncomeCategory Category { get; set; }
    public string? Source { get; set; }
    // Any one payday. The app counts the others from it.
    public string? Date { get; set; }
    
    public Income()
    {
        
    }

    public Income(decimal amount, string frequency, IncomeCategory category, string source, string date) : base(
        amount, frequency)
    {
        
        Category = category;
        Source = source;
        Date = date;
    }
    
}